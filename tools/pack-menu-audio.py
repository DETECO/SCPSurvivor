"""Lossless packing of the approved 16-bit PCM loop (stdlib only)."""
from array import array
from pathlib import Path
import hashlib, struct, sys, wave, zlib
WAV = Path(__file__).resolve().parents[1] / 'assets/audio/menu/presencia-en-la-oscuridad-loop-60s-v1.wav'
with wave.open(str(WAV),'rb') as f:
    channels,width,rate,frames=f.getnchannels(),f.getsampwidth(),f.getframerate(),f.getnframes(); raw=f.readframes(frames)
assert (channels,width,rate,frames)==(2,2,44100,2646000)
original=array('H'); original.frombytes(raw)
if sys.byteorder!='little': original.byteswap()
planes=[]
for ch in range(2):
    a=original[ch::2]
    for _ in range(3):
        for i in range(frames-1,0,-1): a[i]=(a[i]-a[i-1])&65535
    planes.extend([bytes(v&255 for v in a),bytes(v>>8 for v in a)])
encoded=zlib.compress(struct.pack('<4sBBBBII',b'SCPD',1,2,3,0,rate,frames)+b''.join(planes),6)
result=zlib.decompress(encoded); restored=array('H',[0])*(2*frames)
for ch in range(2):
    lo=16+ch*2*frames; hi=lo+frames; a=b=c=0
    for i in range(frames):
        a=(a+result[lo+i]+256*result[hi+i])&65535; b=(b+a)&65535; c=(c+b)&65535; restored[2*i+ch]=c
assert restored==original
WAV.with_suffix('.scpd').write_bytes(encoded)
print(f'PCM exact: {2*frames} samples. WAV {WAV.stat().st_size} -> SCPD {len(encoded)} bytes; savings {100*(1-len(encoded)/WAV.stat().st_size):.2f}%')
print('PCM SHA256:',hashlib.sha256(raw).hexdigest());print('SCPD SHA256:',hashlib.sha256(encoded).hexdigest())
