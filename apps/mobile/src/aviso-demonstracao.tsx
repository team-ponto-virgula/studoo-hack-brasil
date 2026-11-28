import React from 'react';
import { avisoDemonstracao } from '@studoo/contratos';
import { StyleSheet, Text } from 'react-native';
import { cores, fontes } from './tema';

export function AvisoDemonstracao({ origem }: { origem?: string }) {
  const aviso = avisoDemonstracao(origem);
  return aviso && <Text testID="aviso-demonstracao" accessibilityLiveRegion="polite" style={estilo.aviso}>{aviso}</Text>;
}

const estilo = StyleSheet.create({
  aviso: { color: cores.ouroTexto, backgroundColor: cores.alertaFundo, paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 10, fontFamily: fontes.corpo, fontSize: 14, lineHeight: 19, fontWeight: '700' },
});
