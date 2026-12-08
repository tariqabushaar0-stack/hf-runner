"""Cinematic subtitles, no header (user order Dec 8: header removed permanently)."""
import pathlib,sys,runpy
root=pathlib.Path.cwd().resolve()
sys.path.insert(0,str(root))
import premium
from PIL import Image
blank=lambda sc:Image.new("RGBA",(1080,1920),(0,0,0,0))
premium.header_png=blank
premium.B.header_png=blank
from ep12_cinematic import install
install(root,premium)
sys.argv[0]=str(root/"build3.py")
runpy.run_path(str(root/"build3.py"),run_name="__main__")
