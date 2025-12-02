from fastapi import FastAPI, APIRouter, HTTPException, Depends, BackgroundTasks, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional
from datetime import datetime, timezone, timedelta
from dotenv import load_dotenv
from pathlib import Path
import os
import logging
import uuid
from amadeus import Client, ResponseError
from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Amadeus client
amadeus_client = Client(
    client_id=os.getenv('AMADEUS_API_KEY', ''),
    client_secret=os.getenv('AMADEUS_API_SECRET', '')
)

# Create the main app
app = FastAPI(title="Sistema de Busca de Passagens Aéreas")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore", populate_by_name=True)
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    picture: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    session_token: str
    expires_at: datetime
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class FlightSearchRequest(BaseModel):
    origin: str = Field(..., min_length=3, max_length=3)
    destination: str = Field(..., min_length=3, max_length=3)
    departure_date: str
    return_date: Optional[str] = None
    adults: int = Field(1, ge=1, le=9)
    children: int = Field(0, ge=0, le=9)
    cabin_class: Optional[str] = "ECONOMY"
    non_stop: bool = False
    max_price: Optional[float] = None

class FlightAlert(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    origin: str
    destination: str
    max_price: float
    departure_date: Optional[str] = None
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class FlightAlertCreate(BaseModel):
    origin: str
    destination: str
    max_price: float
    departure_date: Optional[str] = None

# Auth dependency
async def get_current_user(request: Request) -> User:
    # Check cookie first
    session_token = request.cookies.get("session_token")
    
    # Fallback to Authorization header
    if not session_token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            session_token = auth_header.replace("Bearer ", "")
    
    if not session_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Find session
    session = await db.user_sessions.find_one({"session_token": session_token})
    if not session or datetime.fromisoformat(session["expires_at"]) < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Invalid or expired session")
    
    # Find user
    user_doc = await db.users.find_one({"id": session["user_id"]}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    
    return User(**user_doc)

# Auth routes
@api_router.post("/auth/session")
async def create_session(request: Request, response: Response):
    """Process session_id from Emergent Auth and create session"""
    session_id = request.headers.get("X-Session-ID")
    if not session_id:
        raise HTTPException(status_code=400, detail="Session ID required")
    
    try:
        # Call Emergent Auth API
        import httpx
        async with httpx.AsyncClient() as client:
            auth_response = await client.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id}
            )
            
            if auth_response.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid session")
            
            user_data = auth_response.json()
        
        # Check if user exists
        existing_user = await db.users.find_one({"email": user_data["email"]})
        
        if not existing_user:
            # Create new user
            user = User(
                id=user_data["id"],
                email=user_data["email"],
                name=user_data["name"],
                picture=user_data.get("picture")
            )
            user_dict = user.model_dump()
            user_dict["created_at"] = user_dict["created_at"].isoformat()
            await db.users.insert_one(user_dict)
            user_id = user.id
        else:
            user_id = existing_user["id"]
        
        # Create session
        session_token = user_data["session_token"]
        expires_at = datetime.now(timezone.utc) + timedelta(days=7)
        
        session = UserSession(
            user_id=user_id,
            session_token=session_token,
            expires_at=expires_at
        )
        
        session_dict = session.model_dump()
        session_dict["expires_at"] = session_dict["expires_at"].isoformat()
        session_dict["created_at"] = session_dict["created_at"].isoformat()
        await db.user_sessions.insert_one(session_dict)
        
        # Set cookie
        response.set_cookie(
            key="session_token",
            value=session_token,
            httponly=True,
            secure=True,
            samesite="none",
            max_age=7*24*60*60,
            path="/"
        )
        
        return {"status": "success", "user": user_data}
    
    except Exception as e:
        logger.error(f"Auth error: {str(e)}")
        raise HTTPException(status_code=500, detail="Authentication failed")

@api_router.get("/auth/me")
async def get_me(user: User = Depends(get_current_user)):
    return user

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    session_token = request.cookies.get("session_token")
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    response.delete_cookie("session_token", path="/")
    return {"status": "success"}

# Flight search routes
@api_router.post("/flights/search")
async def search_flights(search: FlightSearchRequest):
    """Search for flights using Amadeus API or mock data"""
    
    # Check if API keys are configured
    api_key = os.getenv('AMADEUS_API_KEY')
    api_secret = os.getenv('AMADEUS_API_SECRET')
    
    # If no API keys, use mock data for demonstration
    if not api_key or not api_secret:
        logger.info("Using mock flight data (API keys not configured)")
        return generate_mock_flights(search)
    
    try:
        params = {
            "originLocationCode": search.origin,
            "destinationLocationCode": search.destination,
            "departureDate": search.departure_date,
            "adults": search.adults,
            "max": 30
        }
        
        if search.return_date:
            params["returnDate"] = search.return_date
        
        if search.children > 0:
            params["children"] = search.children
        
        if search.cabin_class:
            params["travelClass"] = search.cabin_class
        
        if search.non_stop:
            params["nonStop"] = "true"
        
        response = amadeus_client.shopping.flight_offers_search.get(**params)
        
        flights = []
        for offer in response.data:
            # Extract basic info
            price = float(offer['price']['total'])
            
            # Apply max price filter
            if search.max_price and price > search.max_price:
                continue
            
            # Get airline code
            airline_code = offer['itineraries'][0]['segments'][0]['carrierCode']
            
            # Get airline name
            airline_names = {
                "AD": "Azul",
                "G3": "GOL",
                "LA": "LATAM",
                "AA": "American Airlines",
                "UA": "United Airlines",
                "DL": "Delta",
                "AF": "Air France",
                "LH": "Lufthansa"
            }
            
            flight_data = {
                "id": offer['id'],
                "price": price,
                "currency": offer['price']['currency'],
                "airline_code": airline_code,
                "airline_name": airline_names.get(airline_code, airline_code),
                "itineraries": [],
                "oneWay": len(offer['itineraries']) == 1
            }
            
            # Process itineraries
            for itinerary in offer['itineraries']:
                segments = []
                for segment in itinerary['segments']:
                    segments.append({
                        "departure": {
                            "iataCode": segment['departure']['iataCode'],
                            "at": segment['departure']['at']
                        },
                        "arrival": {
                            "iataCode": segment['arrival']['iataCode'],
                            "at": segment['arrival']['at']
                        },
                        "carrierCode": segment['carrierCode'],
                        "number": segment['number'],
                        "duration": segment['duration']
                    })
                
                flight_data['itineraries'].append({
                    "duration": itinerary['duration'],
                    "segments": segments
                })
            
            flights.append(flight_data)
        
        return {"flights": flights, "count": len(flights)}
    
    except ResponseError as error:
        logger.error(f"Amadeus API error: {error}, falling back to mock data")
        return generate_mock_flights(search)
    except Exception as e:
        logger.error(f"Search error: {str(e)}, falling back to mock data")
        return generate_mock_flights(search)

def generate_mock_flights(search: FlightSearchRequest):
    """Generate mock flight data for demonstration"""
    import random
    from datetime import datetime, timedelta
    
    airlines = [
        {"code": "LA", "name": "LATAM"},
        {"code": "G3", "name": "GOL"},
        {"code": "AD", "name": "Azul"},
        {"code": "AA", "name": "American Airlines"},
        {"code": "UA", "name": "United Airlines"}
    ]
    
    flights = []
    base_price = random.randint(400, 2000)
    
    for i in range(random.randint(5, 12)):
        airline = random.choice(airlines)
        price = base_price + random.randint(-200, 500)
        
        # Apply max price filter
        if search.max_price and price > search.max_price:
            continue
        
        # Parse departure date
        dep_date = datetime.strptime(search.departure_date, "%Y-%m-%d")
        dep_time = dep_date.replace(hour=random.randint(6, 22), minute=random.choice([0, 15, 30, 45]))
        
        # Generate flight duration
        duration_hours = random.randint(2, 8)
        duration_minutes = random.choice([0, 15, 30, 45])
        arr_time = dep_time + timedelta(hours=duration_hours, minutes=duration_minutes)
        
        # Determine if has stops
        has_stop = not search.non_stop and random.random() > 0.6
        
        segments = [{
            "departure": {
                "iataCode": search.origin,
                "at": dep_time.isoformat()
            },
            "arrival": {
                "iataCode": search.destination,
                "at": arr_time.isoformat()
            },
            "carrierCode": airline["code"],
            "number": f"{airline['code']}{random.randint(1000, 9999)}",
            "duration": f"PT{duration_hours}H{duration_minutes}M"
        }]
        
        if has_stop:
            # Add a stop
            stop_airports = ["GIG", "BSB", "CGH", "MIA", "PTY"]
            stop = random.choice([s for s in stop_airports if s not in [search.origin, search.destination]])
            
            mid_time = dep_time + timedelta(hours=duration_hours // 2)
            layover = timedelta(hours=random.randint(1, 3))
            
            segments = [
                {
                    "departure": {"iataCode": search.origin, "at": dep_time.isoformat()},
                    "arrival": {"iataCode": stop, "at": mid_time.isoformat()},
                    "carrierCode": airline["code"],
                    "number": f"{airline['code']}{random.randint(1000, 9999)}",
                    "duration": f"PT{duration_hours // 2}H{duration_minutes}M"
                },
                {
                    "departure": {"iataCode": stop, "at": (mid_time + layover).isoformat()},
                    "arrival": {"iataCode": search.destination, "at": arr_time.isoformat()},
                    "carrierCode": airline["code"],
                    "number": f"{airline['code']}{random.randint(1000, 9999)}",
                    "duration": f"PT{duration_hours // 2}H{duration_minutes}M"
                }
            ]
        
        itineraries = [{
            "duration": f"PT{duration_hours}H{duration_minutes}M",
            "segments": segments
        }]
        
        # Add return flight if round trip
        if search.return_date:
            ret_date = datetime.strptime(search.return_date, "%Y-%m-%d")
            ret_time = ret_date.replace(hour=random.randint(6, 22), minute=random.choice([0, 15, 30, 45]))
            ret_arr_time = ret_time + timedelta(hours=duration_hours, minutes=duration_minutes)
            
            return_segments = [{
                "departure": {
                    "iataCode": search.destination,
                    "at": ret_time.isoformat()
                },
                "arrival": {
                    "iataCode": search.origin,
                    "at": ret_arr_time.isoformat()
                },
                "carrierCode": airline["code"],
                "number": f"{airline['code']}{random.randint(1000, 9999)}",
                "duration": f"PT{duration_hours}H{duration_minutes}M"
            }]
            
            itineraries.append({
                "duration": f"PT{duration_hours}H{duration_minutes}M",
                "segments": return_segments
            })
        
        flight_data = {
            "id": f"mock-{i}-{random.randint(1000, 9999)}",
            "price": price,
            "currency": "BRL",
            "airline_code": airline["code"],
            "airline_name": airline["name"],
            "itineraries": itineraries,
            "oneWay": not search.return_date
        }
        
        flights.append(flight_data)
    
    # Sort by price
    flights.sort(key=lambda x: x["price"])
    
    return {"flights": flights, "count": len(flights), "mock": True}

@api_router.get("/airports/search")
async def search_airports(query: str):
    """Search airports by city or airport name"""
    try:
        response = amadeus_client.reference_data.locations.get(
            keyword=query,
            subType="AIRPORT"
        )
        
        airports = []
        for airport in response.data:
            airports.append({
                "iataCode": airport['iataCode'],
                "name": airport['name'],
                "city": airport['address']['cityName'],
                "country": airport['address']['countryName']
            })
        
        return {"airports": airports}
    except Exception as e:
        logger.error(f"Airport search error: {str(e)}")
        return {"airports": []}

# Alert routes
@api_router.post("/alerts", response_model=FlightAlert)
async def create_alert(
    alert_data: FlightAlertCreate,
    user: User = Depends(get_current_user)
):
    """Create a new flight price alert"""
    alert = FlightAlert(
        user_id=user.id,
        origin=alert_data.origin,
        destination=alert_data.destination,
        max_price=alert_data.max_price,
        departure_date=alert_data.departure_date
    )
    
    alert_dict = alert.model_dump()
    alert_dict["created_at"] = alert_dict["created_at"].isoformat()
    
    await db.flight_alerts.insert_one(alert_dict)
    return alert

@api_router.get("/alerts", response_model=List[FlightAlert])
async def get_alerts(user: User = Depends(get_current_user)):
    """Get user's flight price alerts"""
    alerts = await db.flight_alerts.find(
        {"user_id": user.id, "is_active": True},
        {"_id": 0}
    ).to_list(100)
    
    for alert in alerts:
        if isinstance(alert['created_at'], str):
            alert['created_at'] = datetime.fromisoformat(alert['created_at'])
    
    return alerts

@api_router.delete("/alerts/{alert_id}")
async def delete_alert(
    alert_id: str,
    user: User = Depends(get_current_user)
):
    """Delete a flight price alert"""
    result = await db.flight_alerts.update_one(
        {"id": alert_id, "user_id": user.id},
        {"$set": {"is_active": False}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Alerta não encontrado")
    
    return {"status": "success"}

# Email notification function
def send_price_alert_email(user_email: str, alert_data: dict):
    """Send price drop alert email"""
    try:
        api_key = os.getenv('SENDGRID_API_KEY')
        if not api_key:
            logger.error("SendGrid API key not configured")
            return
        
        sender_email = os.getenv('SENDER_EMAIL', 'noreply@flightdeals.com')
        
        subject = f"🎉 Alerta de Preço: {alert_data['origin']} → {alert_data['destination']}"
        
        html_content = f"""
        <html>
            <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #0066FF 0%, #0F172A 100%); padding: 30px; text-align: center;">
                    <h1 style="color: white; margin: 0;">✈️ Alerta de Preço!</h1>
                </div>
                <div style="padding: 30px; background: #f8fafc;">
                    <h2 style="color: #0F172A;">Encontramos um ótimo preço para você!</h2>
                    <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <p style="font-size: 18px; color: #0F172A; margin: 10px 0;">
                            <strong>{alert_data['origin']}</strong> → <strong>{alert_data['destination']}</strong>
                        </p>
                        <p style="font-size: 24px; color: #0066FF; margin: 10px 0;">
                            <strong>{alert_data['currency']} {alert_data['price']}</strong>
                        </p>
                        <p style="color: #64748B;">Abaixo do seu limite de {alert_data['currency']} {alert_data['max_price']}</p>
                    </div>
                    <p style="color: #64748B; font-size: 14px;">Este alerta foi criado em seu painel de controle.</p>
                </div>
            </body>
        </html>
        """
        
        message = Mail(
            from_email=sender_email,
            to_emails=user_email,
            subject=subject,
            html_content=html_content
        )
        
        sg = SendGridAPIClient(api_key)
        sg.send(message)
        logger.info(f"Alert email sent to {user_email}")
    except Exception as e:
        logger.error(f"Email error: {str(e)}")

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()