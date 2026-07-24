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

:: Abre o navegador automaticamente em 3 segundos
timeout /t 3 /nobreak >nul
start "" http://localhost:3000

:: Inicia o servidor Next.js em produção
npm start
