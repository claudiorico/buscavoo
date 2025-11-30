import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Plane, Search, Bell, TrendingDown, MapPin } from 'lucide-react';

const Landing = ({ user }) => {
  const navigate = useNavigate();

  const handleAuth = () => {
    const redirectUrl = encodeURIComponent(`${window.location.origin}/dashboard`);
    window.location.href = `https://auth.emergentagent.com/?redirect=${redirectUrl}`;
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="fixed top-0 w-full bg-white/80 backdrop-blur-md z-50 border-b border-[#E2E8F0]">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Plane className="text-[#0066FF]" size={32} />
            <span className="text-2xl font-bold text-[#0F172A]" style={{ fontFamily: 'Outfit' }}>VooBusca</span>
          </div>
          <div className="flex items-center gap-4">
            {user ? (
              <>
                <button
                  onClick={() => navigate('/dashboard')}
                  className="text-[#64748B] hover:text-[#0F172A] transition-colors"
                  data-testid="dashboard-link"
                >
                  Dashboard
                </button>
                <button
                  onClick={() => navigate('/search')}
                  className="btn-primary"
                  data-testid="search-flights-btn"
                >
                  Buscar Voos
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => navigate('/search')}
                  className="text-[#64748B] hover:text-[#0F172A] transition-colors"
                  data-testid="search-link"
                >
                  Buscar Voos
                </button>
                <button
                  onClick={handleAuth}
                  className="btn-primary"
                  data-testid="login-btn"
                >
                  Entrar
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6">
        <div className="container mx-auto text-center max-w-4xl">
          <h1 
            className="text-[#0F172A] mb-6 tracking-tight" 
            style={{ fontFamily: 'Outfit', textWrap: 'balance' }}
          >
            Encontre as melhores passagens aéreas em tempo real
          </h1>
          <p className="text-xl text-[#64748B] mb-12 max-w-2xl mx-auto">
            Compare preços de múltiplas companhias aéreas e receba alertas quando os preços caírem.
          </p>
          <div className="flex gap-4 justify-center flex-wrap">
            <button
              onClick={() => navigate('/search')}
              className="btn-primary text-lg px-10 py-4"
              data-testid="hero-search-btn"
            >
              <Search className="inline mr-2" size={20} />
              Buscar Voos Agora
            </button>
            {!user && (
              <button
                onClick={handleAuth}
                className="btn-secondary text-lg px-10 py-4"
                data-testid="hero-login-btn"
              >
                Criar Conta Grátis
              </button>
            )}
          </div>
        </div>

        {/* Hero Image */}
        <div className="container mx-auto mt-16 max-w-5xl">
          <div 
            className="relative rounded-2xl overflow-hidden shadow-2xl" 
            style={{ 
              backgroundImage: 'url(https://images.unsplash.com/photo-1723539281142-c2bad79bc694?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NjZ8MHwxfHNlYXJjaHwxfHxhaXJwbGFuZSUyMHdpbmRvdyUyMHZpZXclMjBibHVlJTIwc2t5fGVufDB8fHx8MTc2NDUzMTgwNnww&ixlib=rb-4.1.0&q=85)',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              height: '400px'
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent"></div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 px-6 bg-[#F8FAFC]">
        <div className="container mx-auto max-w-6xl">
          <h2 
            className="text-center text-[#0F172A] mb-16" 
            style={{ fontFamily: 'Outfit' }}
          >
            Como Funciona
          </h2>
          <div className="grid md:grid-cols-3 gap-12">
            <div className="text-center">
              <div className="w-16 h-16 bg-[#0066FF]/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <Search className="text-[#0066FF]" size={32} />
              </div>
              <h3 className="text-xl font-semibold text-[#0F172A] mb-4" style={{ fontFamily: 'Outfit' }}>
                Busca Inteligente
              </h3>
              <p className="text-[#64748B]">
                Compare preços de múltiplas companhias aéreas incluindo LATAM, GOL, Azul e outras em segundos.
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-[#FF6B00]/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <TrendingDown className="text-[#FF6B00]" size={32} />
              </div>
              <h3 className="text-xl font-semibold text-[#0F172A] mb-4" style={{ fontFamily: 'Outfit' }}>
                Preços em Tempo Real
              </h3>
              <p className="text-[#64748B]">
                Veja os preços atualizados constantemente e encontre as melhores ofertas disponíveis.
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-[#10B981]/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <Bell className="text-[#10B981]" size={32} />
              </div>
              <h3 className="text-xl font-semibold text-[#0F172A] mb-4" style={{ fontFamily: 'Outfit' }}>
                Alertas de Preço
              </h3>
              <p className="text-[#64748B]">
                Receba notificações por email quando os preços caírem abaixo do seu limite.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Destinations Section */}
      <section className="py-24 px-6">
        <div className="container mx-auto max-w-6xl">
          <h2 
            className="text-center text-[#0F172A] mb-16" 
            style={{ fontFamily: 'Outfit' }}
          >
            Destinos Populares
          </h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div 
              className="relative rounded-xl overflow-hidden shadow-lg group cursor-pointer" 
              style={{ height: '300px' }}
              onClick={() => navigate('/search')}
              data-testid="destination-rio"
            >
              <img 
                src="https://images.unsplash.com/photo-1567710726191-c0b9b167239a?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHwyfHxSaW8lMjBkZSUyMEphbmVpcm8lMjBjaHJpc3QlMjByZWRlZW1lciUyMHN1bm55fGVufDB8fHx8MTc2NDUzMTgwOHww&ixlib=rb-4.1.0&q=85"
                alt="Rio de Janeiro"
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end">
                <div className="p-6 text-white">
                  <h3 className="text-2xl font-bold mb-2" style={{ fontFamily: 'Outfit' }}>Rio de Janeiro</h3>
                  <p className="text-white/90 flex items-center gap-2">
                    <MapPin size={16} /> A partir de R$ 450
                  </p>
                </div>
              </div>
            </div>

            <div 
              className="relative rounded-xl overflow-hidden shadow-lg group cursor-pointer" 
              style={{ height: '300px' }}
              onClick={() => navigate('/search')}
              data-testid="destination-paris"
            >
              <img 
                src="https://images.unsplash.com/photo-1637179515556-2ad0055eb4fb?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzV8MHwxfHNlYXJjaHwxfHxQYXJpcyUyMGVpZmZlbCUyMHRvd2VyJTIwc3Vuc2V0fGVufDB8fHx8MTc2NDUzMTgxMHww&ixlib=rb-4.1.0&q=85"
                alt="Paris"
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end">
                <div className="p-6 text-white">
                  <h3 className="text-2xl font-bold mb-2" style={{ fontFamily: 'Outfit' }}>Paris</h3>
                  <p className="text-white/90 flex items-center gap-2">
                    <MapPin size={16} /> A partir de R$ 2.890
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-6 bg-gradient-to-r from-[#0066FF] to-[#0052CC]">
        <div className="container mx-auto max-w-4xl text-center">
          <h2 className="text-white mb-6" style={{ fontFamily: 'Outfit' }}>
            Pronto para Economizar?
          </h2>
          <p className="text-xl text-white/90 mb-8">
            Comece a buscar as melhores passagens aéreas agora mesmo.
          </p>
          <button
            onClick={() => navigate('/search')}
            className="bg-white text-[#0066FF] px-10 py-4 rounded-full font-semibold text-lg hover:bg-[#F8FAFC] transition-all shadow-xl"
            data-testid="cta-search-btn"
          >
            Buscar Voos
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 bg-[#0F172A] text-white">
        <div className="container mx-auto text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Plane size={24} />
            <span className="text-xl font-bold" style={{ fontFamily: 'Outfit' }}>VooBusca</span>
          </div>
          <p className="text-white/70">
            © 2025 VooBusca. Todos os direitos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
