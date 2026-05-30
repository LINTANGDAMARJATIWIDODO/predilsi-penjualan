TRAINING_DATA = [
    {"biaya_iklan": 4200000, "harga_produk": 118000, "jumlah_promosi": 5, "kunjungan_toko": 980, "penjualan": 245},
    {"biaya_iklan": 5100000, "harga_produk": 120000, "jumlah_promosi": 7, "kunjungan_toko": 1130, "penjualan": 284},
    {"biaya_iklan": 5900000, "harga_produk": 119000, "jumlah_promosi": 6, "kunjungan_toko": 1285, "penjualan": 318},
    {"biaya_iklan": 6400000, "harga_produk": 122000, "jumlah_promosi": 8, "kunjungan_toko": 1420, "penjualan": 352},
    {"biaya_iklan": 7200000, "harga_produk": 124000, "jumlah_promosi": 9, "kunjungan_toko": 1580, "penjualan": 401},
    {"biaya_iklan": 8100000, "harga_produk": 126000, "jumlah_promosi": 12, "kunjungan_toko": 1905, "penjualan": 486},
    {"biaya_iklan": 8800000, "harga_produk": 128000, "jumlah_promosi": 13, "kunjungan_toko": 2050, "penjualan": 523},
    {"biaya_iklan": 9600000, "harga_produk": 130000, "jumlah_promosi": 14, "kunjungan_toko": 2260, "penjualan": 572},
]

FEATURES = ["biaya_iklan", "harga_produk", "jumlah_promosi", "kunjungan_toko"]
PRODUCT_FEATURES = ["harga_satuan", "jumlah_pembelian"]
PRODUCT_TRAINING_DATA = [
    {"harga_satuan": 3500, "jumlah_pembelian": 10, "total_penjualan": 94018},
    {"harga_satuan": 75000, "jumlah_pembelian": 5, "total_penjualan": 375000},
    {"harga_satuan": 24000, "jumlah_pembelian": 7, "total_penjualan": 168000},
    {"harga_satuan": 38000, "jumlah_pembelian": 14, "total_penjualan": 532000},
    {"harga_satuan": 10500, "jumlah_pembelian": 9, "total_penjualan": 94500},
    {"harga_satuan": 16500, "jumlah_pembelian": 6, "total_penjualan": 99000},
    {"harga_satuan": 19000, "jumlah_pembelian": 3, "total_penjualan": 57000},
    {"harga_satuan": 3500, "jumlah_pembelian": 6, "total_penjualan": 21000},
]


def _transpose(matrix):
    return [list(row) for row in zip(*matrix)]


def _matmul(left, right):
    return [
        [sum(a * b for a, b in zip(row, column)) for column in _transpose(right)]
        for row in left
    ]


def _inverse(matrix):
    size = len(matrix)
    augmented = [
        [float(value) for value in row] + [1.0 if index == col else 0.0 for col in range(size)]
        for index, row in enumerate(matrix)
    ]

    for col in range(size):
        pivot_row = max(range(col, size), key=lambda row: abs(augmented[row][col]))
        augmented[col], augmented[pivot_row] = augmented[pivot_row], augmented[col]

        pivot = augmented[col][col]
        if abs(pivot) < 1e-12:
            raise ValueError("Data latih tidak cukup bervariasi untuk membentuk model regresi.")

        augmented[col] = [value / pivot for value in augmented[col]]

        for row in range(size):
            if row == col:
                continue
            factor = augmented[row][col]
            augmented[row] = [
                value - factor * augmented[col][idx]
                for idx, value in enumerate(augmented[row])
            ]

    return [row[size:] for row in augmented]


def train_model(data=None, features=None, target="penjualan"):
    data = data or TRAINING_DATA
    features = features or FEATURES
    x = [[1.0] + [row[feature] for feature in features] for row in data]
    y = [[row[target]] for row in data]

    xt = _transpose(x)
    coefficients = _matmul(_matmul(_inverse(_matmul(xt, x)), xt), y)
    coefficients = [row[0] for row in coefficients]

    actual = [row[target] for row in data]
    predictions = [predict_with_coefficients(coefficients, row, features) for row in data]
    mean_actual = sum(actual) / len(actual)
    ss_total = sum((value - mean_actual) ** 2 for value in actual)
    ss_residual = sum((a - p) ** 2 for a, p in zip(actual, predictions))
    r2_score = 1 - (ss_residual / ss_total)

    return coefficients, r2_score


def predict_with_coefficients(coefficients, payload, features=None):
    features = features or FEATURES
    values = [1.0] + [float(payload[feature]) for feature in features]
    return sum(coefficient * value for coefficient, value in zip(coefficients, values))


def predict_sales(payload):
    coefficients, r2_score = train_model()
    prediction = predict_with_coefficients(coefficients, payload)
    prediction = max(0, prediction)

    stock_summary = {}
    if "total_stok" in payload:
        stock_balance = payload["total_stok"] - prediction
        stock_summary = {
            "total_stok": payload["total_stok"],
            "sisa_stok": stock_balance,
            "status_stok": "Stok Aman" if stock_balance >= 0 else "Perlu Restock",
        }

    return {
        "prediction": prediction,
        "r2_score": r2_score,
        "coefficients": {
            "intercept": coefficients[0],
            **{feature: coefficients[index + 1] for index, feature in enumerate(FEATURES)},
        },
        "method": "Multiple Linear Regression",
        **stock_summary,
    }


def predict_product_sales(payload):
    coefficients, r2_score = train_model(
        PRODUCT_TRAINING_DATA,
        PRODUCT_FEATURES,
        "total_penjualan",
    )
    prediction = max(0, predict_with_coefficients(coefficients, payload, PRODUCT_FEATURES))

    stock_summary = {}
    if "total_stok" in payload:
        stock_balance = payload["total_stok"] - payload["jumlah_pembelian"]
        stock_summary = {
            "total_stok": payload["total_stok"],
            "sisa_stok": stock_balance,
            "status_stok": "Stok Aman" if stock_balance >= 0 else "Perlu Restock",
        }

    return {
        "prediction": prediction,
        "r2_score": r2_score,
        "rmse": (
            sum(
                (
                    row["total_penjualan"]
                    - predict_with_coefficients(coefficients, row, PRODUCT_FEATURES)
                )
                ** 2
                for row in PRODUCT_TRAINING_DATA
            )
            / len(PRODUCT_TRAINING_DATA)
        )
        ** 0.5,
        "coefficients": {
            "intercept": coefficients[0],
            **{feature: coefficients[index + 1] for index, feature in enumerate(PRODUCT_FEATURES)},
        },
        "method": "Multiple Linear Regression",
        **stock_summary,
    }
