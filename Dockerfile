FROM python:3.12-slim

WORKDIR /app

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

RUN pip install --no-cache-dir \
    fastapi==0.110.1 \
    uvicorn==0.25.0 \
    python-dotenv==1.0.1 \
    pymongo==4.6.3 \
    motor==3.3.1 \
    "pydantic>=2.6.4,<3" \
    "email-validator>=2.2.0,<3" \
    "requests>=2.31.0,<3" \
    tzdata

COPY backend/server.py backend/waitlist_emails.py ./backend/
COPY frontend/public/ ./frontend/public/

WORKDIR /app/backend

EXPOSE 8001

CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8001"]
