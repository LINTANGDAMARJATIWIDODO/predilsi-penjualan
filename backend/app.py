from flask import Flask, jsonify, request
from flask_cors import CORS

from regression import FEATURES, PRODUCT_FEATURES, predict_product_sales, predict_sales

app = Flask(__name__)
CORS(app)

STOCK_FIELD = "total_stok"


@app.get("/health")
def health():
    return jsonify({"status": "ok"})


@app.post("/predict")
def predict():
    payload = request.get_json(silent=True) or {}
    if all(field in payload for field in PRODUCT_FEATURES):
        try:
            cleaned_payload = {field: float(payload[field]) for field in PRODUCT_FEATURES}
            if STOCK_FIELD in payload:
                cleaned_payload[STOCK_FIELD] = float(payload[STOCK_FIELD])
        except (TypeError, ValueError):
            return jsonify({"error": "Semua input prediksi harus berupa angka."}), 400

        if any(value < 0 for value in cleaned_payload.values()):
            return jsonify({"error": "Input prediksi tidak boleh bernilai negatif."}), 400

        return jsonify(predict_product_sales(cleaned_payload))

    missing_fields = [field for field in FEATURES if field not in payload]

    if missing_fields:
        return jsonify({"error": f"Field wajib belum diisi: {', '.join(missing_fields)}"}), 400

    try:
        cleaned_payload = {field: float(payload[field]) for field in FEATURES}
        if STOCK_FIELD in payload:
            cleaned_payload[STOCK_FIELD] = float(payload[STOCK_FIELD])
    except (TypeError, ValueError):
        return jsonify({"error": "Semua input prediksi harus berupa angka."}), 400

    if any(value < 0 for value in cleaned_payload.values()):
        return jsonify({"error": "Input prediksi tidak boleh bernilai negatif."}), 400

    return jsonify(predict_sales(cleaned_payload))


if __name__ == "__main__":
    app.run(debug=True, port=5000)
