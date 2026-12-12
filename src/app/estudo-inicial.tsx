'use client';

import dynamic from 'next/dynamic';

export const EstudoInicial = dynamic(() => import('./estudo').then((modulo) => modulo.Estudo));
