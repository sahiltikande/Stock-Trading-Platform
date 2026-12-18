# test_sms.py
from twilio.rest import Client
from dotenv import load_dotenv
import os

load_dotenv()

if not os.getenv("TEST_PHONE"):
    raise SystemExit("Set TEST_PHONE in .env (e.g. +91XXXXXXXXXX) to run this test.")

client = Client(
    os.getenv("TWILIO_ACCOUNT_SID"),
    os.getenv("TWILIO_AUTH_TOKEN")
)

try:
    message = client.messages.create(
        body="NeuroTrade test OTP: 123456. Valid for 5 minutes.",
        from_=os.getenv("TWILIO_PHONE"),
        to=os.getenv("TEST_PHONE")
    )
    print(f"SUCCESS! SID: {message.sid}")
    print("Check your phone for the SMS!")
except Exception as e:
    print(f"FAILED: {e}")