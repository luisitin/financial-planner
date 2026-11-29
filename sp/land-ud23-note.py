import sys,runpy
for f in ("land-ud3-note.py","land-ud2-note.py"): runpy.run_path(sys.argv[3]+"/"+f, run_name="__main__")
