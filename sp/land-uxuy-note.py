import os, sys, runpy
here = os.path.dirname(os.path.abspath(__file__))
# batches ux and uy land together: each batch's own notes script, one after the other, with the same arguments
for f in ("land-ux-note.py", "land-uy-note.py"):
    runpy.run_path(os.path.join(here, f), run_name="__main__")
