import json
from api import app

def test_vocal_endpoint():
    print("Testing /api/analyze/vocal endpoint...")
    client = app.test_client()
    
    # Dummy mel-spectrogram features (300, 180)
    dummy_features = [[0.1] * 180] * 300
    
    response = client.post('/api/analyze/vocal', 
                           data=json.dumps({'features': dummy_features}),
                           content_type='application/json')
    
    print(f"Status Code: {response.status_code}")
    data = json.loads(response.data)
    
    if response.status_code == 200 and data['success']:
        print("PASS: Endpoint returned valid analysis.")
        print(f"Emotion: {data['analysis']['emotion']}")
        print(f"Is Mock: {data['analysis'].get('is_mock', False)}")
    else:
        print(f"FAIL: {data.get('error', 'Unknown error')}")

if __name__ == '__main__':
    test_vocal_endpoint()
