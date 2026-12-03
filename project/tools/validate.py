from html.parser import HTMLParser
from pathlib import Path
import json,subprocess,collections,xml.etree.ElementTree as ET
import os
os.chdir(Path(__file__).resolve().parents[1])
class P(HTMLParser):
 def __init__(self):super().__init__();self.ids=[];self.local=[];self.clips=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if 'id' in a:self.ids.append(a['id'])
  if 'src' in a:self.local.append(a['src'])
  if 'data-start' in a and 'data-duration' in a:self.clips.append((float(a['data-start']),float(a['data-duration'])))
p=P();p.feed(Path('index.html').read_text())
assert not [i for i,n in collections.Counter(p.ids).items() if n>1]
assert all(Path(s).exists() for s in p.local)
t=json.load(open('src/timing.json'));dur=t['duration']
assert len(t['scenes'])==11 and len(p.clips)==36,len(p.clips)
assert all(a>=0 and d>0 and a+d<=dur+1e-4 for a,d in p.clips)
for f in Path('assets/img').glob('*.svg'):ET.parse(f)
assert len(list(Path('assets/img').glob('*.svg')))==11
assert all(Path(f'assets/audio/original/{i:02d}-{j:02d}.mp3').stat().st_size>1000 for i in range(11) for j in range(2))
assert all(abs(t['scenes'][i]['end']-t['scenes'][i+1]['start'])<.00001 for i in range(10))
a=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0','assets/audio/mix.mp3']))
assert abs(a-dur)<.1
print('PASS: unique IDs, all asset references, 11 SVGs, 22 audio clips, continuous timing, audio duration',a)
