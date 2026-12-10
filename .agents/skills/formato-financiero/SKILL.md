---
name: formato-financiero
description: Úsala cuando crees, modifiques o revises componentes del dashboard que muestren montos de dinero, porcentajes o fechas. Define cómo deben formatearse.
---

# Formato financiero del dashboard

## Objetivo
Estandarizar la presentación de montos monetarios, porcentajes y períodos temporales en el frontend del dashboard financiero, eliminando formateos duplicados inline y valores de período fijos.

## Entradas
- Utilidades de formateo en `frontend/src/lib/financial-utils.ts`.
- Componentes visuales en `frontend/src/App.tsx` y `frontend/src/components/dashboard/*.tsx`.

## Salidas
- Montos en tarjetas KPI y tooltips formateados con `formatCurrency()` (ej. `$64,989`).
- Porcentajes en tarjetas KPI y tooltips formateados con `formatPercent()` (ej. `65.0%`).
- Período del encabezado derivado dinámicamente de los datos cargados (ej. `Dec 2025 - Nov 2026`).

## Criterios de aceptación
1. ¿Todos los montos monetarios y porcentajes en tarjetas KPI y tooltips usan exclusivamente `formatCurrency()` y `formatPercent()` de `frontend/src/lib/financial-utils.ts`, sin llamadas directas a `.toFixed()` en componentes TSX?
2. ¿Todo monto monetario en tarjetas KPI y tooltips se muestra con símbolo `$`, separador de miles y 0 decimales (ej. `$64,989`)?
3. ¿Todo porcentaje en tarjetas KPI y tooltips se muestra con 1 decimal y `%` al final (ej. `65.0%`)?
4. ¿El período pasado a `DashboardHeader` en `frontend/src/App.tsx` se calcula dinámicamente desde `monthlyData` (primer y último mes) en lugar de usar un string hardcodeado como `"2024 - Full Year"`?

## Cómo verificar
1. Revisar `frontend/src/App.tsx` y `frontend/src/components/dashboard/*.tsx` verificando que no existan `.toFixed(1)` inline en tooltips ni años hardcodeados en `DashboardHeader`.
2. Ejecutar `docker compose exec frontend npm run test && docker compose exec frontend npm run build` y comprobar en el navegador (`http://localhost:5173`) que el encabezado muestra el rango real de los datos y los tooltips coinciden con las tarjetas KPI.
