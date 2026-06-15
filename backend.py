# backend.py
import pickle
import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend requests

# Load your trained XGBoost model
MODEL_PATH = "best_resale_model.pkl"
with open(MODEL_PATH, "rb") as f:
    model = pickle.load(f)

# IMPORTANT: Feature order MUST match the model's training order
# Based on your model's feature_names from the pickle file
FEATURE_NAMES = [
    "Brand_enc", "Model_enc", "Color_enc", "OSVersion_enc", "PriceTier_enc",
    "ReleaseYear", "AgeYears", "StorageGB", "RAMGB", "BatteryHealthPct", "Is5G",
    "OriginalPriceINR", "CurrentRetailINR", "ConditionScore", "ScreenScore",
    "BodyScore", "OverallHealthScore", "TotalFaults", "ScreenBrokenScratch",
    "ScreenDeadSpotLine", "BodyScratchDent", "BodyPanelMissingBroken",
    "BackCameraWorking", "FrontCameraWorking", "CameraGlassBroken",
    "ChargingPortWorking", "SpeakerWorking", "BatteryFaulty", "WiFiWorking",
    "CallsWorking", "TouchScreenWorking", "VolumeButtonWorking",
    "PowerButtonWorking", "HasWarranty", "HasGSTBill", "OriginalCharger", "OriginalBox"
]

@app.route('/predict', methods=['POST'])
def predict():
    try:
        data = request.get_json()
        
        # Extract features in correct order
        features = []
        for feature_name in FEATURE_NAMES:
            if feature_name not in data:
                return jsonify({"error": f"Missing feature: {feature_name}"}), 400
            features.append(float(data[feature_name]))
        
        # Make prediction
        X = np.array([features])
        prediction = model.predict(X)[0]
        
        return jsonify({
            "predicted_price": round(float(prediction), 2),
            "status": "success"
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/health', methods=['GET'])
def health():
    return jsonify({"status": "healthy", "model_loaded": True})

if __name__ == '__main__':
    print("🚀 Starting Flask server...")
    print("📊 Model loaded successfully")
    print("📍 Server running at http://localhost:5000")
    print("🎯 Prediction endpoint: POST http://localhost:5000/predict")
    app.run(host='0.0.0.0', port=5000, debug=True)