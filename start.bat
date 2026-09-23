@echo off
echo ==========================================
echo Starting SME RAG System
echo ==========================================

echo Starting Python Backend...
start "SME RAG Backend" cmd /k "cd backend && call ..\venv\Scripts\activate.bat && python manage.py runserver"

echo Starting React Frontend...
start "SME RAG Frontend" cmd /k "cd frontend && npm run dev"

echo Both services have been started in separate windows!
pause
