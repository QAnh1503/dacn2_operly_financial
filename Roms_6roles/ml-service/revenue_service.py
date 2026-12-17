
from pathlib import Path
import xgboost as xgb


# Xác định đường dẫn thư mục chứa model
BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "models" / "revenue_forecasting.json"


# Khởi tạo Revenue Forecasting Model
revenue_model = xgb.Booster()

# Tải model đã huấn luyện từ Google Colab
revenue_model.load_model(str(MODEL_PATH))


# Danh sách 14 features theo đúng thứ tự lúc training
REVENUE_FEATURES = [
    "day_of_week",
    "day",
    "month",
    "quarter",
    "is_weekend",
    "day_of_year",
    "week_of_year",
    "revenue_lag_1",
    "revenue_lag_7",
    "revenue_lag_14",
    "revenue_lag_30",
    "revenue_rolling_mean_7",
    "revenue_rolling_mean_14",
    "revenue_rolling_mean_30"
]


# Kiểm tra số lượng features
assert revenue_model.num_features() == len(REVENUE_FEATURES), (
    "Revenue model feature count does not match!"
)


print("Revenue Forecasting Model loaded successfully!")
print("Number of features:", revenue_model.num_features())



import pandas as pd
import numpy as np


def create_revenue_features(history, forecast_date):
    """
    Tạo 14 features cho một ngày cần dự báo.

    Parameters:
        history: Danh sách doanh thu lịch sử theo ngày.
        forecast_date: Ngày cần dự báo.

    Returns:
        DataFrame chứa đúng 14 features.
    """

    # Chuyển lịch sử thành Pandas Series
    revenue_history = pd.Series(history, dtype=float)

    # Chuyển ngày dự báo về dạng Timestamp
    forecast_date = pd.Timestamp(forecast_date)

    # Kiểm tra dữ liệu lịch sử
    if len(revenue_history) < 30:
        raise ValueError(
            "At least 30 days of revenue history are required."
        )

    if not np.isfinite(revenue_history).all():
        raise ValueError(
            "Revenue history contains invalid values."
        )

    # Calendar Features
    day_of_week = forecast_date.dayofweek
    day = forecast_date.day
    month = forecast_date.month
    quarter = forecast_date.quarter
    is_weekend = int(day_of_week >= 5)
    day_of_year = forecast_date.dayofyear
    week_of_year = forecast_date.isocalendar().week

    # Lag Features
    revenue_lag_1 = revenue_history.iloc[-1]
    revenue_lag_7 = revenue_history.iloc[-7]
    revenue_lag_14 = revenue_history.iloc[-14]
    revenue_lag_30 = revenue_history.iloc[-30]

    # Rolling Mean Features
    revenue_rolling_mean_7 = revenue_history.iloc[-7:].mean()
    revenue_rolling_mean_14 = revenue_history.iloc[-14:].mean()
    revenue_rolling_mean_30 = revenue_history.iloc[-30:].mean()

    # Tạo DataFrame theo đúng thứ tự training
    features = pd.DataFrame([{
        "day_of_week": day_of_week,
        "day": day,
        "month": month,
        "quarter": quarter,
        "is_weekend": is_weekend,
        "day_of_year": day_of_year,
        "week_of_year": week_of_year,
        "revenue_lag_1": revenue_lag_1,
        "revenue_lag_7": revenue_lag_7,
        "revenue_lag_14": revenue_lag_14,
        "revenue_lag_30": revenue_lag_30,
        "revenue_rolling_mean_7": revenue_rolling_mean_7,
        "revenue_rolling_mean_14": revenue_rolling_mean_14,
        "revenue_rolling_mean_30": revenue_rolling_mean_30
    }], columns=REVENUE_FEATURES)

    return features



def predict_revenue(history, forecast_date):
    """
    Dự báo doanh thu cho một ngày.

    Parameters:
        history: Danh sách doanh thu lịch sử theo ngày.
        forecast_date: Ngày cần dự báo.

    Returns:
        Giá trị doanh thu dự báo.
    """

    # Tạo 14 features
    features = create_revenue_features(
        history,
        forecast_date
    )

    # Chuyển DataFrame thành XGBoost DMatrix
    dmatrix = xgb.DMatrix(
        features,
        feature_names=REVENUE_FEATURES
    )

    # Thực hiện dự báo
    prediction = revenue_model.predict(dmatrix)

    # Lấy giá trị dự báo
    predicted_revenue = float(prediction[0])

    # Đảm bảo doanh thu dự báo không âm
    predicted_revenue = max(0.0, predicted_revenue)

    return predicted_revenue



def forecast_revenue(history, start_date, horizon):
    """
    Recursive Forecasting cho nhiều ngày liên tiếp.

    Parameters:
        history: Danh sách doanh thu lịch sử theo ngày.
        start_date: Ngày bắt đầu dự báo.
        horizon: Số ngày cần dự báo.

    Returns:
        DataFrame chứa doanh thu dự báo từng ngày.
    """

    if horizon <= 0:
        raise ValueError("Horizon must be greater than 0.")

    # Sao chép dữ liệu lịch sử để không thay đổi dữ liệu gốc
    working_history = list(history)

    # Ngày bắt đầu dự báo
    current_date = pd.Timestamp(start_date)

    predictions = []

    for step in range(horizon):

        # Dự báo doanh thu ngày hiện tại
        predicted_revenue = predict_revenue(
            working_history,
            current_date
        )

        # Lưu kết quả
        predictions.append({
            "date": current_date,
            "predicted_revenue": predicted_revenue
        })

        # Cập nhật lịch sử bằng kết quả dự báo
        working_history.append(predicted_revenue)

        # Chuyển sang ngày tiếp theo
        current_date += pd.Timedelta(days=1)

    return pd.DataFrame(predictions)



