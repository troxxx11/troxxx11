import os, requests, pytest

BASE_URL = "https://559c65a0-511a-4908-a1e9-459e74a3391d.preview.emergentagent.com"

@pytest.fixture(scope="session")
def base_url():
    return BASE_URL

@pytest.fixture
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s
