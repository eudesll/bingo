"""Grava as vozes de public/voz com o modelo Kokoro.

Uso: python scripts/vozes.py PASTA_DO_MODELO [nome ...]
Sem nomes, grava tudo. Dependências: pip install kokoro-onnx lameenc numpy
A pasta precisa de kokoro-v1.0.onnx e voices-v1.0.bin:
https://github.com/thewh1teagle/kokoro-onnx/releases
Ouça o resultado: algumas palavras curtas pedem outra frase ou velocidade.
"""
import sys
from pathlib import Path

import lameenc
import numpy as np
from kokoro_onnx import Kokoro

UNITS = 'zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove'.split()
TENS = {2: 'vinte', 3: 'trinta', 4: 'quarenta', 5: 'cinquenta', 6: 'sessenta', 7: 'setenta'}
LETTERS = ['Bê', 'Í', 'Ene', 'Gê', 'Ó']
VOICES = {'dora': 'pf_dora', 'alex': 'pm_alex'}


def words(n):
    return UNITS[n] if n < 20 else TENS[n // 10] + (f' e {UNITS[n % 10]}' if n % 10 else '')


LINES = {str(n): f'{LETTERS[(n - 1) // 15]}... {words(n)}!' for n in range(1, 76)} | {
    'bingo': 'Bingo! Temos um ganhador!',
    'linha': 'Bingo! Linha completa!', 'coluna': 'Bingo! Coluna completa!', 'diagonal': 'Bingo! Diagonal completa!',
    'cantos': 'Bingo! Quatro cantos!', 'cheia': 'Bingo! Cartela cheia!',
    'fazer-o-l': 'Bingo! Vamos fazer o éle!', 'pinheirinho': 'Bingo! Pinheirinho de Natal!', 'x-tudo': 'Bingo! Saiu um xis-tudo!',
    'panetone': 'Bingo! Panetone sem passas!', 'sorriso': 'Bingo! Sorriso banguela!', 'brinde': 'Bingo! Taça do brinde!',
    'seta': 'Bingo! Seta pro banheiro!', 'coracao': 'Bingo! Coração de mãe!', 'foto-da-familia': 'Bingo! Moldura da foto da família!',
}


def master(a):
    """Corta o silêncio, nivela o volume e suaviza o fim."""
    loud = np.where(np.abs(a) > .012)[0]
    a = a[max(0, loud[0] - 600):loud[-1] + 2400]
    a = a * (.16 / np.sqrt((a[np.abs(a) > .02] ** 2).mean()))
    a = np.tanh(a * 1.1) * .9
    a[-1200:] *= np.linspace(1, 0, 1200)
    return a


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    model, names = Path(sys.argv[1]), sys.argv[2:] or list(LINES)
    kokoro = Kokoro(str(model / 'kokoro-v1.0.onnx'), str(model / 'voices-v1.0.bin'))
    for folder, voice in VOICES.items():
        out = Path(__file__).parent.parent / 'public/voz' / folder
        for name in names:
            audio, rate = kokoro.create(LINES[name], voice=voice, speed=.92, lang='pt-br')
            enc = lameenc.Encoder()
            enc.set_bit_rate(64); enc.set_in_sample_rate(rate); enc.set_channels(1); enc.set_quality(2); enc.silence()
            pcm = (master(np.asarray(audio).squeeze()) * 32767).astype('<i2').tobytes()
            (out / f'{name}.mp3').write_bytes(enc.encode(pcm) + enc.flush())
            print(folder, name)


if __name__ == '__main__':
    main()
