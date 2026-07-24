@echo off
:: ============================================================
:: Executável / Inicializador do Sistema Gerenciador de Finanças
:: ============================================================
title FinançasApp - Gerenciador de Finanças Pessoais
color 0A

echo.
echo ============================================================
echo   Iniciando o Sistema Gerenciador de Finanças Pessoais...
echo ============================================================
echo.

cd /d "%~dp0"

:: 1. Inicia o servidor Next.js em segundo plano
start /b npm run dev

:: 2. Aguarda 3 segundos para o servidor subir na porta 3000
timeout /t 3 /nobreak >nul

:: 3. Abre o navegador automaticamente
start "" http://localhost:3000
