@echo off
echo Creating Python Virtual Environment...
python -m venv .venv
if %errorlevel% neq 0 (
    py -m venv .venv
)
echo Virtual environment created in .venv folder.
echo To activate, run: .venv\Scripts\activate
