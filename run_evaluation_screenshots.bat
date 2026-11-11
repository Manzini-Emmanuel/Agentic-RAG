@echo off
REM ==============================================================================
REM Autonomous SME RAG - Dissertation Chapter 5 Test Output Runner
REM ==============================================================================
cd /d "%~dp0backend"
if "%1"=="" (
    ..\venv\Scripts\python.exe run_dissertation_tests.py --figure all
) else (
    ..\venv\Scripts\python.exe run_dissertation_tests.py --figure %1
)
pause

