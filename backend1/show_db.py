import sqlite3
import pandas as pd
import os

conn = sqlite3.connect('db.sqlite3')
tables = pd.read_sql("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'core_%';", conn)

output = "# Database Tables Overview\n\nHere is a preview of the custom tables in your project database.\n\n"

for t in tables['name']:
    output += f"## {t}\n\n"
    df = pd.read_sql(f"SELECT * FROM {t} LIMIT 10", conn)
    output += df.to_markdown(index=False) + "\n\n"

conn.close()

with open(r'C:\Users\DELL\.gemini\antigravity-ide\brain\ff5003e0-7d5a-4043-80d3-30b66563379f\database_overview.md', 'w') as f:
    f.write(output)
