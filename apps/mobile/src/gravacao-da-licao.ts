import { useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder, type AudioRecorder, type RecordingOptions } from 'expo-audio';

function useGravadorDoExpo(opcoes: RecordingOptions) {
  const gravador = useAudioRecorder(opcoes);
  return () => gravador;
}

// O construtor Android exige uma Activity e recebe as opções do formato no primeiro nível.
const useCriarGravador = Platform.OS === 'android'
  ? (opcoes: RecordingOptions) => () => new AudioModule.AudioRecorder({ ...opcoes, ...opcoes.android })
  : useGravadorDoExpo;

async function encerrar(gravador: AudioRecorder) {
  try {
    await gravador.stop();
    return gravador.uri;
  } finally {
    if (Platform.OS === 'android') gravador.release();
    await setAudioModeAsync({ allowsRecording: false }).catch(() => {});
  }
}

export function useGravacaoDaLicao(medirVolume = false) {
  const criar = useCriarGravador({ ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: medirVolume });
  const ativo = useRef<AudioRecorder | null>(null);
  const ciclo = useRef(0);

  async function iniciar() {
    const tentativa = ciclo.current;
    const podeGravar = () => ciclo.current === tentativa && AppState.currentState === 'active';
    const gravador = criar();
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      if (!podeGravar()) return false;
      await gravador.prepareToRecordAsync();
      if (!podeGravar()) return false;
      gravador.record();
      ativo.current = gravador;
      return true;
    } finally {
      if (ativo.current !== gravador) await encerrar(gravador).catch(() => {});
    }
  }

  async function parar() {
    // Também cancela o preparo pendente se o app voltar ao primeiro plano antes da resposta nativa.
    ciclo.current++;
    const gravador = ativo.current;
    ativo.current = null;
    return gravador ? encerrar(gravador) : null;
  }

  return { ativo, iniciar, parar };
}
