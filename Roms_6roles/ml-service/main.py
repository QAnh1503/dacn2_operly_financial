
from datetime import date, timedelta
from typing import List

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from revenue_service import forecast_revenue
from demand_service import forecast_demand


# ============================================================
# 1. INITIALIZE FASTAPI
# ============================================================

app = FastAPI(
    title="Operly ML Service",
    description="Machine Learning API for Operly Restaurant Management System",
    version="1.0.0"
)


# ============================================================
# 2. REQUEST SCHEMAS
# ============================================================

class RevenueForecastRequest(BaseModel):
    history: List[float] = Field(
        ...,
        min_length=30,
        description="Daily revenue history, ordered from oldest to newest"
    )

    start_date: date

    horizon: int = Field(
        ...,
        gt=0,
        le=365
    )


class DemandForecastRequest(BaseModel):
    history: List[float] = Field(
        ...,
        min_length=30,
        description="Daily demand history for one menu item"
    )

    start_date: date

    horizon: int = Field(
        ...,
        gt=0,
        le=365
    )

    menu_item: str


# ============================================================
# 3. HEALTH CHECK ENDPOINT
# ============================================================

@app.get("/")
def root():
    return {
        "message": "Operly ML Service is running",
        "status": "healthy"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "services": {
            "revenue_forecasting": "loaded",
            "demand_forecasting": "loaded"
        }
    }


# ============================================================
# 4. REVENUE FORECASTING ENDPOINT
# ============================================================

@app.post("/forecast/revenue")
def revenue_forecasting(request: RevenueForecastRequest):

    try:
        result = forecast_revenue(
            history=request.history,
            start_date=request.start_date,
            horizon=request.horizon
        )

        result["date"] = result["date"].dt.strftime("%Y-%m-%d")

        return {
            "success": True,
            "model": "XGBoost",
            "forecast_type": "revenue",
            "data": result.to_dict(orient="records")
        }

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


# ============================================================
# 5. DEMAND FORECASTING ENDPOINT
# ============================================================

@app.post("/forecast/demand")
def demand_forecasting(request: DemandForecastRequest):

    try:
        result = forecast_demand(
            history=request.history,
            start_date=request.start_date,
            horizon=request.horizon,
            menu_item=request.menu_item
        )

        result["date"] = result["date"].dt.strftime("%Y-%m-%d")

        return {
            "success": True,
            "model": "XGBoost",
            "forecast_type": "demand",
            "menu_item": request.menu_item,
            "data": result.to_dict(orient="records")
        }

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
