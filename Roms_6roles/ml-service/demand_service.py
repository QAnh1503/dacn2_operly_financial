
from pathlib import Path

import xgboost as xgb
import pandas as pd
import numpy as np


# ============================================================
# 1. LOAD DEMAND FORECASTING MODEL
# ============================================================

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = BASE_DIR / "models" / "demand_forecasting.json"

demand_model = xgb.Booster()
demand_model.load_model(str(MODEL_PATH))


# ============================================================
# 2. DEFINE FEATURES
# ============================================================

DEMAND_FEATURES = [
    "day_of_week",
    "month",
    "day",
    "quarter",
    "is_weekend",
    "day_of_year",
    "week_of_year",

    "demand_lag_1",
    "demand_lag_7",
    "demand_lag_14",
    "demand_lag_30",

    "demand_rolling_mean_7",
    "demand_rolling_mean_14",
    "demand_rolling_mean_30",

    "menu_item_California Roll",
    "menu_item_Chicken Teriyaki",
    "menu_item_Dragon Roll",
    "menu_item_Edamame",
    "menu_item_Gyoza",
    "menu_item_Hamachi Kama",
    "menu_item_Matcha Cheesecake",
    "menu_item_Miso Soup",
    "menu_item_Salmon Nigiri",
    "menu_item_Salmon Roll",
    "menu_item_Sashimi Platter",
    "menu_item_Spicy Tuna Roll",
    "menu_item_Tempura Udon",
    "menu_item_Tuna Nigiri",
    "menu_item_Yellowtail Nigiri"
]


# ============================================================
# 3. DEFINE MENU ITEMS
# ============================================================

MENU_ITEMS = [
    "California Roll",
    "Chicken Teriyaki",
    "Dragon Roll",
    "Edamame",
    "Gyoza",
    "Hamachi Kama",
    "Matcha Cheesecake",
    "Miso Soup",
    "Salmon Nigiri",
    "Salmon Roll",
    "Sashimi Platter",
    "Spicy Tuna Roll",
    "Tempura Udon",
    "Tuna Nigiri",
    "Yellowtail Nigiri"
]


# Check model feature count
assert demand_model.num_features() == len(DEMAND_FEATURES), (
    "Demand model feature count does not match DEMAND_FEATURES."
)


# ============================================================
# 4. CREATE DEMAND FEATURES
# ============================================================

def create_demand_features(history, forecast_date, menu_item):

    demand_history = pd.Series(history, dtype=float)

    forecast_date = pd.Timestamp(forecast_date)

    if menu_item not in MENU_ITEMS:
        raise ValueError(f"Unknown menu item: {menu_item}")

    if len(demand_history) < 30:
        raise ValueError(
            "At least 30 days of demand history are required."
        )

    if not np.isfinite(demand_history).all():
        raise ValueError("Demand history contains invalid values.")

    if (demand_history < 0).any():
        raise ValueError("Demand history contains negative values.")

    # Calendar features
    day_of_week = forecast_date.dayofweek
    month = forecast_date.month
    day = forecast_date.day
    quarter = forecast_date.quarter

    is_weekend = int(day_of_week >= 5)

    day_of_year = forecast_date.dayofyear
    week_of_year = forecast_date.isocalendar().week

    # Lag features
    demand_lag_1 = demand_history.iloc[-1]
    demand_lag_7 = demand_history.iloc[-7]
    demand_lag_14 = demand_history.iloc[-14]
    demand_lag_30 = demand_history.iloc[-30]

    # Rolling mean features
    demand_rolling_mean_7 = demand_history.iloc[-7:].mean()
    demand_rolling_mean_14 = demand_history.iloc[-14:].mean()
    demand_rolling_mean_30 = demand_history.iloc[-30:].mean()

    # One-Hot Encoding
    menu_item_features = {
        f"menu_item_{item}": int(item == menu_item)
        for item in MENU_ITEMS
    }

    # Combine all features
    features_dict = {
        "day_of_week": [day_of_week],
        "month": [month],
        "day": [day],
        "quarter": [quarter],
        "is_weekend": [is_weekend],
        "day_of_year": [day_of_year],
        "week_of_year": [week_of_year],

        "demand_lag_1": [demand_lag_1],
        "demand_lag_7": [demand_lag_7],
        "demand_lag_14": [demand_lag_14],
        "demand_lag_30": [demand_lag_30],

        "demand_rolling_mean_7": [demand_rolling_mean_7],
        "demand_rolling_mean_14": [demand_rolling_mean_14],
        "demand_rolling_mean_30": [demand_rolling_mean_30],

        **{
            feature: [value]
            for feature, value in menu_item_features.items()
        }
    }

    features = pd.DataFrame(
        features_dict,
        columns=DEMAND_FEATURES
    )

    return features


# ============================================================
# 5. PREDICT DEMAND
# ============================================================

def predict_demand(history, forecast_date, menu_item):

    features = create_demand_features(
        history,
        forecast_date,
        menu_item
    )

    dmatrix = xgb.DMatrix(
        features,
        feature_names=DEMAND_FEATURES
    )

    prediction = demand_model.predict(dmatrix)

    return max(0.0, float(prediction[0]))


# ============================================================
# 6. RECURSIVE DEMAND FORECASTING
# ============================================================

def forecast_demand(history, start_date, horizon, menu_item):

    if horizon <= 0:
        raise ValueError("Forecast horizon must be greater than 0.")

    if menu_item not in MENU_ITEMS:
        raise ValueError(f"Unknown menu item: {menu_item}")

    working_history = list(history)

    current_date = pd.Timestamp(start_date)

    predictions = []

    for step in range(horizon):

        predicted_demand = predict_demand(
            working_history,
            current_date,
            menu_item
        )

        predictions.append({
            "date": current_date,
            "menu_item": menu_item,
            "predicted_demand": predicted_demand
        })

        # Append prediction for recursive forecasting
        working_history.append(predicted_demand)

        current_date += pd.Timedelta(days=1)

    return pd.DataFrame(predictions)


print("Demand forecasting model loaded successfully.")
print("Number of features:", len(DEMAND_FEATURES))
print("Number of menu items:", len(MENU_ITEMS))
