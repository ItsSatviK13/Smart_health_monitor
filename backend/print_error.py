import traceback
try:
    import app.main
    print("Success loading app.main")
except Exception as e:
    traceback.print_exc()
