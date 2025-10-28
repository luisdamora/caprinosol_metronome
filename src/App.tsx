import { useState, useEffect, useRef } from 'react';

// --- Iconos SVG para Play/Pause ---
// (Usamos SVG en línea para mantenerlo en un solo archivo)
const PlayIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-12 h-12">
    <path fillRule="evenodd" d="M4.5 5.653c0-1.427 1.529-2.33 2.779-1.643l11.54 6.347c1.295.712 1.295 2.573 0 3.286L7.28 19.99c-1.25.687-2.779-.217-2.779-1.643V5.653Z" clipRule="evenodd" />
  </svg>
);

const PauseIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-12 h-12">
    <path fillRule="evenodd" d="M6.75 5.25a.75.75 0 0 1 .75-.75H9a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H7.5a.75.75 0 0 1-.75-.75V5.25Zm7.5 0a.75.75 0 0 1 .75-.75h1.5a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H15a.75.75 0 0 1-.75-.75V5.25Z" clipRule="evenodd" />
  </svg>
);

// --- Componente Principal del Metrónomo ---
export default function App() {
  // --- Estado ---
  const [bpm, setBpm] = useState(30); // BPM de 1 a 60
  const [secondsPerBeat, setSecondsPerBeat] = useState((60 / 30).toFixed(2)); // Nuevo estado para segundos
  const [beatsPerMeasure, setBeatsPerMeasure] = useState(4); // Acento (bip)
  const [isRunning, setIsRunning] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(1); // Latido actual (1-indexed)

  // --- Refs para Audio y Timer ---
  const audioContextRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);

  // --- Función para reproducir el sonido (Bip/Tick) ---
  const playBeep = (isAccent: boolean) => {
    if (!audioContextRef.current) return;
    const context: AudioContext = audioContextRef.current;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    oscillator.frequency.setValueAtTime(isAccent ? 880 : 440, now);
    oscillator.type = 'triangle';
    gain.gain.setValueAtTime(1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.1);
  };

  // --- Efecto Principal (El "motor" del metrónomo) ---
  useEffect(() => {
    if (isRunning) {
      if (timerRef.current !== null) clearInterval(timerRef.current);
      const interval = (60 / bpm) * 1000;

      // --- IMPORTANTE: Sincronizar el primer latido ---
      // Primero, disparamos el latido actual (que es '1' al empezar)
      // para que el sonido y la animación se disparen en el momento 0.
      const isInitialAccent = currentBeat === 1;
      playBeep(isInitialAccent);

      // Luego, configuramos el intervalo para *los siguientes* latidos
      timerRef.current = window.setInterval(() => {
        setCurrentBeat(prevBeat => {
          const nextBeat = (prevBeat % beatsPerMeasure) + 1;
          const isAccent = nextBeat === 1;
          playBeep(isAccent); // Reproducir sonido PARA el próximo latido
          return nextBeat;
        });
      }, interval);

      return () => {
        if (timerRef.current !== null) clearInterval(timerRef.current);
      };
    } else {
      if (timerRef.current !== null) clearInterval(timerRef.current);
      setCurrentBeat(1);
    }
  }, [isRunning, bpm, beatsPerMeasure]); // Dependencias del efecto

  // --- Handler para el botón Play/Pause ---
  const togglePlay = () => {
    if (!audioContextRef.current) {
      const AudioCtx: any = (window as any).AudioContext || (window as any).webkitAudioContext;
      audioContextRef.current = new AudioCtx();
    }
    if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
    setIsRunning(!isRunning);
  };

  // --- Nuevos Handlers para sincronizar BPM y Segundos ---
  const handleBpmChange = (newBpm: number) => {
    const constrainedBpm = Math.max(1, Math.min(60, newBpm));
    setBpm(constrainedBpm);
    setSecondsPerBeat((60 / constrainedBpm).toFixed(2));
  };

  const handleSecondsChange = (newSecondsStr: string) => {
    setSecondsPerBeat(newSecondsStr);
    const newSeconds = parseFloat(newSecondsStr);
    if (!isNaN(newSeconds) && newSeconds > 0) {
      let newBpm = 60 / newSeconds;
      if (newBpm > 60) newBpm = 60;
      if (newBpm < 1) newBpm = 1;
      setBpm(Math.round(newBpm));
    }
  };

  // --- Renderizado del Componente ---
  return (
    <div className="flex items-center justify-center min-h-screen bg-amber-50 font-sans p-4">
      <div className="w-full max-w-md mx-auto bg-gradient-to-br from-red-800 to-orange-600 rounded-3xl shadow-2xl p-6 sm:p-8 text-white relative overflow-hidden">
        
        {/* Decoración: Mandala sutil de fondo (opacidad baja) */}
        <div className="absolute inset-0 opacity-10">
          <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
             <circle cx="50" cy="50" r="40" stroke="white" strokeWidth="1" fill="none" />
             <circle cx="50" cy="50" r="30" stroke="white" strokeWidth="0.5" fill="none" />
             <circle cx="50" cy="50" r="20" stroke="white" strokeWidth="0.5" fill="none" />
             <circle cx="50" cy="50" r="10" stroke="white" strokeWidth="0.25" fill="none" />
             {[0, 60, 120, 180, 240, 300].map(angle => (
                <line key={angle} x1="50" y1="10" x2="50" y2="90" stroke="white" strokeWidth="0.25" transform={`rotate(${angle} 50 50)`} />
             ))}
          </svg>
        </div>
        
        {/* Contenido (sobre la decoración) */}
        <div className="relative z-10">
          
          {/* Definición de Keyframes para la barra de carga */}
          <style>
            {`
              @keyframes fillUp {
                from { width: 0%; }
                to { width: 100%; }
              }
            `}
          </style>

          <h1 className="text-3xl sm:text-4xl font-serif text-amber-200 text-center mb-4">
            Metrónomo
          </h1>
          
          {/* Display de BPM con Pulso */}
          <div className="relative flex justify-center items-center my-6 h-36 sm:h-48">
            
            {/* Círculo de Pulso (Fondo) - AHORA ES UN "POP" RÁPIDO */}
            {(() => {
              const isAccentedBeat = isRunning && currentBeat === 1;
              
              // Clases para la animación de "pop" (expansión y contracción rápidas)
              const scaleClass = isAccentedBeat ? 'scale-100' : 'scale-0';
              const opacityClass = isAccentedBeat ? 'opacity-50' : 'opacity-0';

              return (
                <div
                  className={`
                    absolute w-32 h-32 sm:w-40 sm:h-40 bg-amber-300 rounded-full
                    transition-all ease-out duration-150
                    ${scaleClass}
                    ${opacityClass}
                  `}
                  // La duración de la transición es FIJA y RÁPIDA (150ms)
                />
              );
            })()}
            
            {/* Texto de BPM (Primer plano) */}
            <div className="relative text-center">
              <span className="text-7xl sm:text-9xl font-bold text-white tracking-tighter">
                {bpm}
              </span>
              <span className="text-2xl text-amber-200 ml-2">BPM</span>
            </div>
          </div>

          {/* NUEVA "Loading Line" (Barra de Flujo) */}
          <div className="w-full h-2 bg-red-900/70 rounded-full overflow-hidden mb-8">
            {/* Esta barra se renderiza solo si está corriendo */}
            {isRunning && (
              <div
                // La 'key' es la parte más importante.
                // Al cambiar 'currentBeat' en cada latido, React destruye
                // el div anterior y crea uno nuevo, forzando
                // la animación a reiniciarse desde 0%.
                key={currentBeat} 
                className="h-full bg-amber-300"
                style={{
                  animationName: 'fillUp',
                  animationTimingFunction: 'linear',
                  // La duración de la animación SÍ está ligada al BPM
                  animationDuration: `${(60 / bpm) * 1000}ms`,
                  animationFillMode: 'forwards',
                }}
              />
            )}
          </div>

          {/* Controles de Tempo Sincronizados */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-8 my-8">
            {/* Slider de BPM */}
            <div className="space-y-3">
              <label htmlFor="bpm" className="block text-sm font-medium text-amber-200">
                Velocidad (1 - 60 BPM)
              </label>
              <input
                type="range"
                id="bpm"
                min="1"
                max="60"
                value={bpm}
                onChange={(e) => handleBpmChange(Number(e.target.value))}
                className="w-full h-2 bg-red-900/70 rounded-lg appearance-none cursor-pointer accent-amber-300"
              />
            </div>

            {/* Input de Segundos */}
            <div className="space-y-3">
              <label htmlFor="seconds" className="block text-sm font-medium text-amber-200">
                Segundos por Latido (1 - 60)
              </label>
              <input
                type="number"
                id="seconds"
                min="1"
                max="60"
                step="0.01"
                value={secondsPerBeat}
                onChange={(e) => handleSecondsChange(e.target.value)}
                className="w-full px-4 py-2 bg-red-900/70 border border-transparent rounded-lg text-white placeholder-amber-200/50 focus:outline-none focus:ring-2 focus:ring-amber-300 focus:bg-red-900"
              />
            </div>
          </div>

          {/* Selector de Acento (Bip) */}
          <div className="space-y-3 my-8">
            <label className="block text-sm font-medium text-amber-200">
              Acento ("Bip") cada...
            </label>
            <div className="flex justify-center space-x-2">
              {[2, 3, 4, 5, 6].map((num) => (
                <button
                  key={num}
                  onClick={() => setBeatsPerMeasure(num)}
                  className={`
                    w-12 h-12 rounded-full font-bold transition-all
                    ${beatsPerMeasure === num 
                      ? 'bg-amber-300 text-red-900 scale-110 shadow-lg' 
                      : 'bg-white/20 text-white hover:bg-white/30'
                    }
                  `}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>

          {/* Botón de Play/Pause */}
          <div className="text-center mt-10">
            <button
              onClick={togglePlay}
              className={`
                w-24 h-24 rounded-full flex items-center justify-center
                shadow-xl transition-all duration-200 transform
                focus:outline-none focus:ring-4 focus:ring-amber-300 focus:ring-opacity-50
                ${isRunning 
                  ? 'bg-white text-red-800 hover:bg-gray-200' 
                  : 'bg-amber-300 text-red-900 hover:bg-amber-200 scale-105'
                }
              `}
              aria-label={isRunning ? 'Pausar' : 'Reproducir'}
            >
              {isRunning ? <PauseIcon /> : <PlayIcon />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


