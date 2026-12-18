from fetch_stock_data import (
    connect_db,
    create_tables,
    fetch_stock_data,
    save_to_db
)
from config import STOCKS, YEARS_OF_DATA

engine = connect_db()
create_tables(engine)

for symbol in STOCKS:
    df = fetch_stock_data(symbol, YEARS_OF_DATA)
    if df is not None:
        save_to_db(engine, df, symbol)

print("Railway database initialized successfully!")

