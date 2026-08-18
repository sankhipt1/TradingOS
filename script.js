/* =========================================================
   TRADING OS
   v0.8.0
   Multi-Regime Dashboard Engine
   ========================================================= */


/* ================= LIVE CLOCK ================= */

function updateClock() {

    const clock = document.getElementById("clock");

    if (!clock) {
        return;
    }

    const now = new Date();

    const time = now.toLocaleTimeString("en-IN", {
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
    });

    clock.textContent = time;
}


setInterval(updateClock, 1000);

updateClock();


/* =========================================================
   PAGE NAVIGATION
   ========================================================= */

const dashboardNav =
    document.getElementById("dashboardNav");

const strategySelectionNav =
    document.getElementById("strategySelectionNav");

const checklistNav =
    document.getElementById("checklistNav");

const journalNav =
    document.getElementById("journalNav");

const analyticsNav =
    document.getElementById("analyticsNav");

const dashboardPage =
    document.getElementById("dashboardPage");

const strategySelectionPage =
    document.getElementById("strategySelectionPage");

const checklistPage =
    document.getElementById("checklistPage");

const journalPage =
    document.getElementById("journalPage");

const analyticsPage =
    document.getElementById("analyticsPage");


function clearNavigationActiveState() {

    [dashboardNav, strategySelectionNav, checklistNav, journalNav, analyticsNav]
        .forEach(nav => {
            if (nav) {
                nav.classList.remove("active");
            }
        });
}


function showDashboard() {

    clearNavigationActiveState();

    if (dashboardPage) {
        dashboardPage.style.display = "block";
    }

    if (strategySelectionPage) {
        strategySelectionPage.style.display = "none";
    }

    if (checklistPage) {
        checklistPage.style.display = "none";
    }

    if (journalPage) {
        journalPage.style.display = "none";
    }

    if (analyticsPage) {
        analyticsPage.style.display = "none";
    }

    if (dashboardNav) {
        dashboardNav.classList.add("active");
    }
}


function showStrategySelection() {

    if (dashboardPage) dashboardPage.style.display = "none";
    if (strategySelectionPage) strategySelectionPage.style.display = "block";
    if (checklistPage) checklistPage.style.display = "none";
    if (journalPage) journalPage.style.display = "none";
    if (analyticsPage) analyticsPage.style.display = "none";

    clearNavigationActiveState();
    if (strategySelectionNav) strategySelectionNav.classList.add("active");

    try {
        renderStrategySelection();
    } catch (error) {
        console.error("Strategy Selection error:", error);
    }
}


function showChecklist() {

    clearNavigationActiveState();

    if (dashboardPage) {
        dashboardPage.style.display = "none";
    }

    if (strategySelectionPage) {
        strategySelectionPage.style.display = "none";
    }

    if (journalPage) {
        journalPage.style.display = "none";
    }

    if (analyticsPage) {
        analyticsPage.style.display = "none";
    }

    if (checklistPage) {
        checklistPage.style.display = "block";
    }

    if (checklistNav) {
        checklistNav.classList.add("active");
    }

    /*
     * Keep navigation resilient. If the scoring engine has
     * an error, the Checklist page should still open.
     */

    try {

        if (typeof updateChecklist === "function") {
            updateChecklist();
        }

    } catch (error) {

        console.error(
            "Checklist scoring error:",
            error
        );

    }
}


function showJournal() {

    if (dashboardPage) {
        dashboardPage.style.display = "none";
    }

    if (checklistPage) {
        checklistPage.style.display = "none";
    }

    if (journalPage) {
        journalPage.style.display = "block";
    }

    clearNavigationActiveState();

    if (journalNav) {
        journalNav.classList.add("active");
    }

    try {
        updateChecklist();
    } catch (error) {
        console.error("Journal setup sync error:", error);
    }

    initializeJournalFormFromCurrentSetup();
    renderJournalSnapshot();
    renderJournalHistory();
}


function showAnalytics() {

    if (dashboardPage) dashboardPage.style.display = "none";
    if (checklistPage) checklistPage.style.display = "none";
    if (journalPage) journalPage.style.display = "none";
    if (analyticsPage) analyticsPage.style.display = "block";

    clearNavigationActiveState();

    if (analyticsNav) analyticsNav.classList.add("active");

    renderAnalytics();
}


if (dashboardNav) {

    dashboardNav.addEventListener(
        "click",
        showDashboard
    );
}


if (strategySelectionNav) {
    strategySelectionNav.addEventListener("click", showStrategySelection);
}

if (checklistNav) {

    checklistNav.addEventListener(
        "click",
        showChecklist
    );
}


if (journalNav) {

    journalNav.addEventListener(
        "click",
        showJournal
    );
}


if (analyticsNav) {

    analyticsNav.addEventListener(
        "click",
        showAnalytics
    );
}


/* =========================================================
   BASIC INPUTS
   ========================================================= */

const capitalInput =
    document.getElementById("capital");

const maxRiskInput =
    document.getElementById("maxRisk");

const stopLossInput =
    document.getElementById("stopLoss");

const rrInput =
    document.getElementById("rr");

const pairInput =
    document.getElementById("pair");


/* =========================================================
   LIVE EVALUATION STATE
   ========================================================= */

let latestEvaluation = null;
let latestRiskResult = null;


/* =========================================================
   RISK ENGINE
   ========================================================= */


function updateChecklistPositionSizing(mode, evaluation = null) {
    if (!window.TradingOSRiskEngine?.calculateRiskEngine) return null;

    const resultEvaluation = evaluation || getEvaluationForStrategy(mode);
    const prefixMap = {
        TREND: "trend",
        REVERSAL: "reversal",
        SIDEWAYS: "sideways",
        VOLATILITY: "volatility"
    };
    const prefix = prefixMap[mode];
    if (!prefix) return null;

    const set = (suffix, value) => setText(`${prefix}Sizing${suffix}`, value);
    set("Strategy", strategyName(mode));

    if (!resultEvaluation) {
        set("Risk", "0.00%");
        set("Amount", "$0.00");
        set("Allocation", "0%");
        set("Lot", "0.00");
        setText(`${prefix}SizingStatus`, "WAITING");
        return null;
    }

    const capital = Number(document.getElementById("capital")?.value || 0) || 0;
    const maxRisk = Math.min(10, Math.max(0, Number(document.getElementById("maxRisk")?.value || 0.5) || 0));
    const stopLoss = Number(document.getElementById("stopLoss")?.value || 0) || 0;
    const rr = Number(document.getElementById("rr")?.value || 0) || 0;
    const pair = document.getElementById("pair")?.value || "EURUSD";
    const selections = resultEvaluation.selections || {};

    let context = {};
    if (mode === "TREND") {
        context = {
            strategy:"TREND",
            highATR:["High","Extreme"].includes(selections.atr),
            againstHTFTrend:selections.htfTrend === "Opposing",
            trendLate:["Late","Exhausted"].includes(selections.maturity),
            entryChasing:["Chasing","Late"].includes(selections.entryExtension),
            macroConflict:selections.macro === "Conflict"
        };
    }
    if (mode === "SIDEWAYS") {
        context = {
            strategy:"SIDEWAYS",
            rangeBreakoutRisk:["Moderate","High"].includes(selections.breakoutRisk),
            rangeInvalidated:selections.breakoutStatus === "Expansion Breakout" || (selections.breakoutStatus === "Strong Close" && selections.momentumExpansion === "Strong"),
            entryChasing:selections.priceLocation === "Mid Range",
            poorRR:selections.rrQuality === "<2.0"
        };
    }
    if (mode === "VOLATILITY") {
        context = {
            strategy:"VOLATILITY",
            volatilityPhase:selections.volatilityPhase,
            volatilityState:selections.volState,
            extremeVolatility:selections.volState === "Extreme",
            volatilityEntryLate:["Late","Chasing"].includes(selections.entryExtension),
            entryChasing:selections.entryExtension === "Chasing",
            spreadAbnormal:selections.spreadRisk === "Abnormal",
            liquidityQuality:selections.liquidityEvent === "None"
        };
    }
    if (mode === "REVERSAL") {
        context = { strategy:"REVERSAL", againstHTFTrend:false };
    }

    const takeProfit = stopLoss > 0 && rr > 0 ? stopLoss * rr : 0;
    const risk = window.TradingOSRiskEngine.calculateRiskEngine({
        capital,
        pair,
        stopLoss,
        takeProfit,
        grade: resultEvaluation.grade || "F",
        decision: resultEvaluation.decision?.decision || "NO TRADE",
        maxRisk,
        dailyRiskUsed:0,
        context
    });

    set("Risk", `${risk.finalRisk.toFixed(2)}%`);
    set("Amount", `$${risk.riskAmount.toFixed(2)}`);
    set("Allocation", `${Math.round((risk.gradeAllocation || 0) * 100)}%`);
    set("Lot", risk.positionSize.toFixed(2));

    const statusEl = document.getElementById(`${prefix}SizingStatus`);
    if (statusEl) {
        const decision = resultEvaluation.decision?.decision || "NO TRADE";
        statusEl.textContent = decision === "TRADE" ? "TRADE SIZE" : decision === "WAIT" ? "WAIT" : "NO TRADE";
        statusEl.className = "decision-badge " + (decision === "TRADE" ? "trade" : decision === "WAIT" ? "selective" : "no-trade");
    }

    return risk;
}

function updateAllChecklistPositionSizing() {
    ["TREND","REVERSAL","SIDEWAYS","VOLATILITY"].forEach(mode => {
        updateChecklistPositionSizing(mode, getEvaluationForStrategy(mode));
    });
}

function updateRiskDisplay(evaluation = latestEvaluation) {

    /*
     * The dedicated Risk Engine lives in risk.js.
     * This function is only the UI/controller layer.
     *
     * Flow:
     *
     * Checklist
     *     ↓
     * evaluateSetup()
     *     ↓
     * overall + grade + decision
     *     ↓
     * calculateRiskEngine()
     *     ↓
     * risk UI
     */

    if (
        !window.TradingOSRiskEngine ||
        typeof window.TradingOSRiskEngine.calculateRiskEngine !== "function"
    ) {

        console.error(
            "TradingOS Risk Engine is not loaded."
        );

        return;
    }


    const capital =
        Number(
            capitalInput ? capitalInput.value : 0
        ) || 0;

    const maxRisk =
        Math.min(10, Math.max(0, Number(maxRiskInput ? maxRiskInput.value : 0.5) || 0));

    const stopLoss =
        Number(
            stopLossInput ? stopLossInput.value : 0
        ) || 0;

    const rr =
        Number(
            rrInput ? rrInput.value : 0
        ) || 0;

    const pair =
        pairInput ? pairInput.value : "EURUSD";


    /*
     * Until the Checklist has produced a result,
     * the safest state is NO TRADE / 0% risk.
     */

    const overall =
        evaluation && Number.isFinite(
            Number(evaluation.overall)
        )
            ? Number(evaluation.overall)
            : 0;

    const grade =
        evaluation && evaluation.grade
            ? evaluation.grade
            : "F";

    const decision =
        evaluation && evaluation.decision
            ? evaluation.decision.decision
            : "NO TRADE";


    /*
     * The UI currently asks for stop-loss in pips.
     * For the existing Risk Engine contracts this value
     * is passed directly as the stop-loss distance.
     */

    const takeProfit =
        stopLoss > 0 && rr > 0
            ? stopLoss * rr
            : 0;


    /*
     * Context that can be safely derived from the current
     * Checklist without inventing missing market data.
     */

    const session =
        document.getElementById("checkSession");

    let context = {
        lowLiquidity:
            session
                ? session.value === "Low Liquidity"
                : false
    };

    if (latestEvaluation?.selections) {
        const s = latestEvaluation.selections;

        if (getStrategyMode() === "TREND") {
            context = {
                ...context,
                strategy: "TREND",
                againstHTFTrend: s.htfTrend === "Opposing",
                lowLiquidity: s.session === "Low Liquidity",
                majorNewsApproaching: s.news === "High",
                highATR: s.atr === "High" || s.atr === "Extreme",
                macroConflict: s.macro === "Conflict",
                trendLate: s.maturity === "Late" || s.maturity === "Exhausted",
                entryChasing: s.entryExtension === "Chasing" || s.entryExtension === "Late"
            };
        }

        if (getStrategyMode() === "SIDEWAYS") {
            context = {
                ...context,
                strategy: "SIDEWAYS",
                lowLiquidity: s.session === "Low Liquidity",
                majorNewsApproaching: s.newsRisk === "High",
                rangeBreakoutRisk: ["Moderate", "High"].includes(s.breakoutRisk),
                rangeInvalidated:
                    s.breakoutStatus === "Expansion Breakout" ||
                    (s.breakoutStatus === "Strong Close" && s.momentumExpansion === "Strong"),
                entryChasing: s.priceLocation === "Mid Range",
                poorRR: s.rrQuality === "<2.0"
            };
        }

        if (getStrategyMode() === "VOLATILITY") {
            context = {
                ...context,
                strategy: "VOLATILITY",
                volatilityState: s.volState,
                volatilityPhase: s.volatilityPhase,
                volatilityExpansion: s.atrExpansion,
                extremeVolatility: s.volState === "Extreme",
                highATR: ["High Volatility", "Extreme"].includes(s.volState),
                againstHTFTrend: s.htfDirection === "Opposing",
                lowLiquidity: false,
                majorNewsApproaching: ["Major Event Nearby", "Active Event Spike"].includes(s.newsRisk),
                volatilityEntryLate: ["Late", "Chasing"].includes(s.entryExtension),
                entryChasing: s.entryExtension === "Chasing",
                spreadAbnormal: s.spreadRisk === "Abnormal",
                poorRR: s.rrQuality === "<1.5",
                liquidityQuality: s.liquidityEvent === "None"
            };
        }
    }


    const result =
        window.TradingOSRiskEngine.calculateRiskEngine({

            capital,

            pair,

            stopLoss,

            takeProfit,

            grade,

            decision,

            maxRisk,

            dailyRiskUsed: 0,

            context

        });


    latestRiskResult = result;


    /* =====================================================
       RISK DISPLAY
       ===================================================== */

    const riskPercent =
        document.getElementById("riskPercent");

    if (riskPercent) {

        riskPercent.textContent =
            result.finalRisk.toFixed(2) + "%";
    }


    const riskAmount =
        document.getElementById("riskAmount");

    if (riskAmount) {

        riskAmount.textContent =
            "$" + result.riskAmount.toFixed(2);
    }


    const lotSize =
        document.getElementById("lotSize");

    if (lotSize) {

        lotSize.textContent =
            result.positionSize.toFixed(2);
    }


    const riskAllocation =
        document.getElementById("riskAllocation");

    if (riskAllocation) {
        riskAllocation.textContent = Math.round((result.gradeAllocation || 0) * 100) + "%";
    }

    const expectedRR =
        document.getElementById("expectedRR");

    if (expectedRR) {

        expectedRR.textContent =
            "1 : " + rr;
    }


    return result;
}


/* =========================================================
   RISK INPUT EVENTS
   ========================================================= */

function refreshRiskFromInputs() {

    /*
     * Do not recalculate the Checklist here.
     * Capital, SL, R:R and pair are Risk Engine inputs.
     * Reuse the latest live Checklist result.
     */

    updateRiskDisplay(latestEvaluation);
}


if (capitalInput) {

    capitalInput.addEventListener(
        "input",
        refreshRiskFromInputs
    );
}

if (maxRiskInput) {
    maxRiskInput.addEventListener("input", refreshRiskFromInputs);
}


if (stopLossInput) {

    stopLossInput.addEventListener(
        "input",
        refreshRiskFromInputs
    );
}


if (rrInput) {

    rrInput.addEventListener(
        "change",
        refreshRiskFromInputs
    );
}


if (pairInput) {

    pairInput.addEventListener(
        "change",
        refreshRiskFromInputs
    );
}


/* =========================================================
   ELEMENT HELPER
   ========================================================= */

function getElement(id) {

    return document.getElementById(id);
}

/* Shared UI text helper used by every strategy renderer. */
function setText(id, value) {
    const element = getElement(id);
    if (element) element.textContent = value;
}


/* =========================================================
   STRATEGY SELECTION ENGINE
   ========================================================= */

function getStrategySelectionsForMode(mode) {
    const value = id => getElement(id)?.value ?? "";
    if (mode === "TREND") return {
        strategyMode:"TREND", direction:value("trendDirection"), marketRegime:value("trendMarketRegime"), ema50:value("trendEMA50"), emaStack:value("trendEMAStack"), adx:value("trendADX"), vwapRegime:value("trendVWAPRegime"), maturity:value("trendMaturity"), htfTrend:value("trendHTF"), htfLocation:value("trendHTFLocation"), liquidityContext:value("trendLiquidityContext"), impulse:value("trendImpulse"), structure:value("trendStructure"), pullback:value("trendPullback"), ema8Retest:value("trendEMA8Retest"), orderBlock:value("trendOrderBlock"), valueLocation:value("trendValueLocation"), extension:value("trendExtension"), ema8Trigger:value("trendEMA8Trigger"), candle:value("trendCandle"), microBOS:value("trendMicroBOS"), cvd:value("trendCVD"), mfi:value("trendMFI"), volume:value("trendVolume"), session:value("trendSession"), macro:value("trendMacro"), stopPlacement:value("trendStopPlacement"), rrQuality:value("trendRRQuality"), targetSpace:value("trendTargetSpace"), atr:value("trendATR"), news:value("trendNews"), entryExtension:value("trendEntryExtension")
    };
    if (mode === "VOLATILITY") return {
        strategyMode:"VOLATILITY", direction:value("bias")||"Bullish", volState:value("volState"), volatilityPhase:value("volatilityPhase"), atrPercentile:value("volATRPercentile"), atrExpansion:value("volATRExpansion"), candleRange:value("volCandleRange"), volumeExpansion:value("volVolumeExpansion"), htfDirection:value("volHTFDirection"), liquidityLocation:value("volLiquidityLocation"), liquidityEvent:value("volLiquidityEvent"), structure:value("volStructure"), breakoutQuality:value("volBreakoutQuality"), displacement:value("volDisplacement"), emaStack:value("volEMAStack"), vwapAcceptance:value("volVWAPAcceptance"), retest:value("volRetest"), setupType:value("volSetupType"), cvd:value("volCVD"), triggerCandle:value("volTriggerCandle"), microBOS:value("volMicroBOS"), participation:value("volParticipation"), stopPlacement:value("volStopPlacement"), rrQuality:value("volRRQuality"), entryExtension:value("volEntryExtension"), spreadRisk:value("volSpreadRisk"), newsRisk:value("volNewsRisk")
    };
    if (mode === "SIDEWAYS") return {
        strategyMode:"SIDEWAYS", direction:value("sideDirection"), marketStructure:value("sideMarketStructure"), ema50:value("sideEMA50"), ema8:value("sideEMA8"), vwapState:value("sideVWAPState"), rangeBoundaries:value("sideRangeBoundaries"), rangeDuration:value("sideRangeDuration"), priceLocation:value("sidePriceLocation"), distanceMidpoint:value("sideDistanceMid"), targetSpace:value("sideTargetSpace"), oppositeBoundary:value("sideOppositeBoundary"), liquidityPool:value("sideLiquidityPool"), liquiditySweep:value("sideLiquiditySweep"), sweepDepth:value("sideSweepDepth"), returnInside:value("sideReturnInside"), rejection:value("sideRejection"), candle:value("sideCandle"), microStructure:value("sideMicroStructure"), cvd:value("sideCVD"), mfi:value("sideMFI"), emaConfirmation:value("sideEMAConfirmation"), vwapConfirmation:value("sideVWAPConfirmation"), volume:value("sideVolume"), momentum:value("sideMomentum"), stopPlacement:value("sideStopPlacement"), rrQuality:value("sideRRQuality"), riskTargetSpace:value("sideRiskTargetSpace"), breakoutRisk:value("sideBreakoutRisk"), newsRisk:value("sideNewsRisk"), breakoutStatus:value("sideBreakoutStatus"), retestStatus:value("sideRetestStatus"), momentumExpansion:value("sideMomentumExpansion")
    };
    return { strategyMode:"REVERSAL", htfLocation:value("checkHTF"), liquidity:value("checkLiquidity"), marketStructure:value("checkStructure"), orderFlow:value("checkOrderFlow"), vwap:value("checkVWAP"), ema:value("checkEMA"), mfi:value("checkMFI"), candle:value("checkCandle"), session:value("checkSession") };
}

function getStrategyFiltersForMode(mode) {
    if (mode !== "REVERSAL") return { strategyMode: mode };
    const value = id => getElement(id)?.value;
    return { strategyMode:"REVERSAL", htfLocation:value("filterHTF") === "true", liquiditySweep:value("filterLiquidity") === "true", displacement:value("filterDisplacement") === "true", structureShift:value("filterStructure") === "true", midRange:value("filterMidRange") === "true" };
}

function evaluateAllStrategies() {
    return ["TREND","REVERSAL","SIDEWAYS","VOLATILITY"].map(mode => {
        const result = evaluateSetup(getStrategySelectionsForMode(mode), getStrategyFiltersForMode(mode));
        return { mode, result };
    });
}

function getDecisionRank(result) {
    const decision = result?.decision?.decision;
    return decision === "TRADE" ? 3 : decision === "SELECTIVE" ? 2 : decision === "WAIT" ? 1 : 0;
}

function renderHistoricalCalibration(currentMode, currentScore = 0) {
    const el = getElement("strategyHistoricalCalibration");
    if (!el) return;
    const pair = pairInput?.value || "EURUSD";
    const trades = getJournalTrades().filter(t => (t.result === "Win" || t.result === "Loss") && t.checklist?.strategyMode === currentMode);
    const relevant = trades.filter(t => t.pair === pair && Math.abs(Number(t.overallScore || 0) - Number(currentScore || 0)) <= 10);
    const pool = relevant.length >= 10 ? relevant : trades;
    if (!pool.length) {
        el.innerHTML = '<div class="analytics-empty">No historical trades for this strategy yet. Log trades to calibrate the model.</div>';
        return;
    }
    const wins = pool.filter(t => t.result === "Win").length;
    const winRate = wins / pool.length * 100;
    const avgR = pool.reduce((sum,t) => {
        const risk = Number(t.riskAmount || 0);
        if (risk > 0) return sum + (Number(t.pnl || 0) / risk);
        if (t.result === "Win") return sum + Number(t.rr || 0);
        if (t.result === "Loss") return sum - 1;
        return sum;
    }, 0) / pool.length;
    const expectancy = avgR;
    const meaningful = pool.length >= 30;
    const scope = relevant.length >= 10 ? `${pair} · score ±10` : `${currentMode} history`;
    el.innerHTML = `
        <div class="historical-summary-grid">
            <div><span>SAMPLE</span><strong>${pool.length}</strong><small>${scope}</small></div>
            <div><span>WIN RATE</span><strong>${winRate.toFixed(1)}%</strong><small>${meaningful ? "CALIBRATED" : "INSUFFICIENT SAMPLE"}</small></div>
            <div><span>AVG R</span><strong>${avgR >= 0 ? "+" : ""}${avgR.toFixed(2)}R</strong><small>Per trade</small></div>
            <div><span>EXPECTANCY</span><strong>${expectancy >= 0 ? "+" : ""}${expectancy.toFixed(2)}R</strong><small>Historical</small></div>
        </div>
        <div class="historical-row"><span>Current score</span><strong>${currentScore}/100</strong><small>${pair} · ${currentMode}</small><i style="width:${Math.min(100, Math.max(0,currentScore))}%"></i></div>
        <div class="historical-note">Historical probability is descriptive journal evidence, not a forward guarantee. A 30+ trade sample is required before the OS labels the result calibrated.</div>`;
}


function renderStrategySelection() {
    const evaluated = evaluateAllStrategies();
    const sorted = evaluated.slice().sort((a,b) => (getDecisionRank(b.result)-getDecisionRank(a.result)) || (b.result.overall-a.result.overall));
    evaluated.forEach(({mode,result}) => {
        setText(`strategyScore${mode}`, result.overall);
        setText(`strategyGrade${mode}`, result.grade);
        setText(`strategyDecision${mode}`, result.decision?.decision || "WAIT");
        const card = getElement(`regimeCard${mode}`);
        if (card) card.className=`regime-card ${mode.toLowerCase()} ${result.decision?.decision?.toLowerCase().replace(' ','-')||'wait'}`;
        if (card && !card.dataset.bound) {
            card.dataset.bound = "1";
            card.addEventListener("click", () => {
                const selector = getElement("checkStrategyMode");
                if (selector) { selector.value = mode; }
                showChecklist();
            });
        }
    });
    const primary=sorted[0];
    const runner=sorted[1];
    const names={TREND:"TREND",REVERSAL:"REVERSAL",SIDEWAYS:"SIDEWAYS",VOLATILITY:"VOLATILITY"};
    setText("recommendedStrategy", names[primary.mode]);
    setText("recommendedConfidence", `${primary.result.overall}/100`);
    setText("recommendedStrategyReason", `${primary.result.grade} · ${primary.result.decision?.decision || 'WAIT'} · ${primary.result.decision?.gate || 'MODEL RANK'}. ${primary.result.decision?.reason?.[0] || 'Review the strategy checklist.'}`);
    const conflict=primary.result.overall-runner.result.overall <= 10 || (getDecisionRank(primary.result)===getDecisionRank(runner.result) && getDecisionRank(primary.result)>=2);
    const c=getElement("strategyConflict"), cr=getElement("strategyConflictReasons");
    if(c){ c.className=`strategy-conflict ${conflict?'warning':'clear'}`; c.textContent=conflict?'⚠ REGIME CONFLICT':'✓ NO MATERIAL REGIME CONFLICT'; }
    if(cr) cr.innerHTML=conflict ? `• ${names[primary.mode]} ${primary.result.overall} vs ${names[runner.mode]} ${runner.result.overall}<br>• Multiple strategies remain actionable — use the higher-quality checklist and wait for entry confirmation.` : `• ${names[primary.mode]} leads by ${primary.result.overall-runner.result.overall} points.<br>• Secondary: ${names[runner.mode]} ${runner.result.overall}.`;
    const rankEl=getElement("strategyRanking"); if(rankEl) rankEl.innerHTML=sorted.map((x,i)=>`<div class="strategy-rank-row"><b>#${i+1}</b><span>${names[x.mode]}</span><strong>${x.result.grade}</strong><em>${x.result.overall}</em></div>`).join('');
    const setup=Math.round((primary.result.setup?.total||0)/(primary.result.setup?.maximum||100)*100), entry=Math.round((primary.result.entry?.total||0)/(primary.result.entry?.maximum||100)*100);
    const action=setup<60?'NO TRADE':entry<60?'WAIT':setup>=85&&entry>=85?'A+ TRADE':setup>=70&&entry>=70?'TRADE':'SELECTIVE';
    setText('selectionSetupQuality',`${setup}/100`); setText('selectionEntryQuality',`${entry}/100`); setText('selectionTradeAction',action);
    renderHistoricalCalibration(primary.mode, primary.result.overall);
}


/* =========================================================
   GET CHECKLIST
   ========================================================= */

function getStrategyMode() {

    const mode = getElement("checkStrategyMode");

    return mode ? mode.value : "REVERSAL";
}


/* =========================================================
   GET CHECKLIST
   ========================================================= */

function getChecklistSelections() {

    const strategyMode = getStrategyMode();

    if (strategyMode === "TREND") {

        const value = id => getElement(id)?.value ?? "";

        return {
            strategyMode: "TREND",
            direction: value("trendDirection"),
            marketRegime: value("trendMarketRegime"),
            ema50: value("trendEMA50"),
            emaStack: value("trendEMAStack"),
            adx: value("trendADX"),
            vwapRegime: value("trendVWAPRegime"),
            maturity: value("trendMaturity"),
            htfTrend: value("trendHTF"),
            htfLocation: value("trendHTFLocation"),
            liquidityContext: value("trendLiquidityContext"),
            impulse: value("trendImpulse"),
            structure: value("trendStructure"),
            pullback: value("trendPullback"),
            ema8Retest: value("trendEMA8Retest"),
            orderBlock: value("trendOrderBlock"),
            valueLocation: value("trendValueLocation"),
            extension: value("trendExtension"),
            ema8Trigger: value("trendEMA8Trigger"),
            candle: value("trendCandle"),
            microBOS: value("trendMicroBOS"),
            cvd: value("trendCVD"),
            mfi: value("trendMFI"),
            volume: value("trendVolume"),
            session: value("trendSession"),
            macro: value("trendMacro"),
            stopPlacement: value("trendStopPlacement"),
            rrQuality: value("trendRRQuality"),
            targetSpace: value("trendTargetSpace"),
            atr: value("trendATR"),
            news: value("trendNews"),
            entryExtension: value("trendEntryExtension")
        };
    }

    if (strategyMode === "VOLATILITY") {
        const value = id => getElement(id)?.value ?? "";
        return {
            strategyMode: "VOLATILITY",
            direction: value("bias") || "Bullish",
            volState: value("volState"),
            volatilityPhase: value("volatilityPhase"),
            atrPercentile: value("volATRPercentile"),
            atrExpansion: value("volATRExpansion"),
            candleRange: value("volCandleRange"),
            volumeExpansion: value("volVolumeExpansion"),
            htfDirection: value("volHTFDirection"),
            liquidityLocation: value("volLiquidityLocation"),
            liquidityEvent: value("volLiquidityEvent"),
            structure: value("volStructure"),
            breakoutQuality: value("volBreakoutQuality"),
            displacement: value("volDisplacement"),
            emaStack: value("volEMAStack"),
            vwapAcceptance: value("volVWAPAcceptance"),
            retest: value("volRetest"),
            setupType: value("volSetupType"),
            cvd: value("volCVD"),
            triggerCandle: value("volTriggerCandle"),
            microBOS: value("volMicroBOS"),
            participation: value("volParticipation"),
            stopPlacement: value("volStopPlacement"),
            rrQuality: value("volRRQuality"),
            entryExtension: value("volEntryExtension"),
            spreadRisk: value("volSpreadRisk"),
            newsRisk: value("volNewsRisk")
        };
    }

    if (strategyMode === "SIDEWAYS") {

        const value = id => getElement(id)?.value ?? "";

        return {

            strategyMode: "SIDEWAYS",

            direction: value("sideDirection"),
            marketStructure: value("sideMarketStructure"),
            ema50: value("sideEMA50"),
            ema8: value("sideEMA8"),
            vwapState: value("sideVWAPState"),
            rangeBoundaries: value("sideRangeBoundaries"),
            rangeDuration: value("sideRangeDuration"),

            priceLocation: value("sidePriceLocation"),
            distanceMidpoint: value("sideDistanceMid"),
            targetSpace: value("sideTargetSpace"),
            oppositeBoundary: value("sideOppositeBoundary"),

            liquidityPool: value("sideLiquidityPool"),
            liquiditySweep: value("sideLiquiditySweep"),
            sweepDepth: value("sideSweepDepth"),
            returnInside: value("sideReturnInside"),
            rejection: value("sideRejection"),

            candle: value("sideCandle"),
            microStructure: value("sideMicroStructure"),
            cvd: value("sideCVD"),
            mfi: value("sideMFI"),
            emaConfirmation: value("sideEMAConfirmation"),
            vwapConfirmation: value("sideVWAPConfirmation"),
            volume: value("sideVolume"),
            momentum: value("sideMomentum"),

            stopPlacement: value("sideStopPlacement"),
            rrQuality: value("sideRRQuality"),
            riskTargetSpace: value("sideRiskTargetSpace"),
            breakoutRisk: value("sideBreakoutRisk"),
            newsRisk: value("sideNewsRisk"),
            breakoutStatus: value("sideBreakoutStatus"),
            retestStatus: value("sideRetestStatus"),
            momentumExpansion: value("sideMomentumExpansion")

        };
    }

    return {

        strategyMode: "REVERSAL",

        htfLocation:
            getElement("checkHTF").value,

        liquidity:
            getElement("checkLiquidity").value,

        marketStructure:
            getElement("checkStructure").value,

        orderFlow:
            getElement("checkOrderFlow").value,

        vwap:
            getElement("checkVWAP").value,

        ema:
            getElement("checkEMA").value,

        mfi:
            getElement("checkMFI").value,

        candle:
            getElement("checkCandle").value,

        session:
            getElement("checkSession").value

    };
}


/* =========================================================
   GET FILTERS
   ========================================================= */

function getMandatoryFilters() {

    if (getStrategyMode() === "TREND") {
        return { strategyMode: "TREND" };
    }

    if (getStrategyMode() === "VOLATILITY") {
        return { strategyMode: "VOLATILITY" };
    }

    if (getStrategyMode() === "SIDEWAYS") {

        return {
            strategyMode: "SIDEWAYS"
        };
    }

    return {

        strategyMode: "REVERSAL",

        htfLocation:
            getElement("filterHTF").value === "true",

        liquiditySweep:
            getElement("filterLiquidity").value === "true",

        displacement:
            getElement("filterDisplacement").value === "true",

        structureShift:
            getElement("filterStructure").value === "true",

        midRange:
            getElement("filterMidRange").value === "true"

    };
}


/* =========================================================
   STRATEGY MODE UI
   ========================================================= */

function updateStrategyModeUI() {

    const mode = getStrategyMode();

    const reversal =
        getElement("reversalModule");

    const sideways =
        getElement("sidewaysModule");

    const trend =
        getElement("trendModule");

    const volatility =
        getElement("volatilityModule");

    const title =
        document.querySelector("#checklistPage .page-title");

    const subtitle =
        document.querySelector("#checklistPage .page-subtitle");

    if (reversal) {
        reversal.style.display =
            mode === "REVERSAL" ? "block" : "none";
    }

    if (sideways) {
        sideways.style.display =
            mode === "SIDEWAYS" ? "block" : "none";
    }

    if (trend) {
        trend.style.display =
            mode === "TREND" ? "block" : "none";
    }

    if (volatility) {
        volatility.style.display =
            mode === "VOLATILITY" ? "block" : "none";
    }

    if (title) {
        title.textContent =
            mode === "SIDEWAYS"
                ? "Sideways / Range Checklist"
                : mode === "TREND"
                    ? "Trend Following Checklist"
                    : mode === "VOLATILITY"
                        ? "Volatility Checklist"
                        : "Reversal Checklist";
    }

    if (subtitle) {
        subtitle.textContent =
            mode === "SIDEWAYS"
                ? "Liquidity-sweep mean reversion evaluation"
                : mode === "TREND"
                    ? "Continuation, pullback and order-flow evaluation"
                    : mode === "VOLATILITY"
                        ? "Volatility expansion, liquidity and execution evaluation"
                        : "Institutional confluence evaluation";
    }
}


/* =========================================================
   DASHBOARD SYNCHRONIZATION
   ========================================================= */



function updateDashboardFromEvaluation(result) {

    if (!result) {
        return;
    }


    const overallScore =
        getElement("overallScore");

    if (overallScore) {

        overallScore.textContent =
            result.overall;
    }


    const setupScore =
        getElement("setupScore");

    if (setupScore) {

        setupScore.textContent =
            result.setup.total;
    }


    const entryScore =
        getElement("entryScore");

    if (entryScore) {

        entryScore.textContent =
            result.entry.total;
    }

    const setupMax =
        getElement("setupMax");

    if (setupMax) {
        setupMax.textContent =
            result.setup.maximum ?? 80;
    }

    const entryMax =
        getElement("entryMax");

    if (entryMax) {
        entryMax.textContent =
            result.entry.maximum ?? 20;
    }


    const confidence =
        getElement("confidence");

    if (confidence) {

        confidence.textContent =
            result.overall;
    }


    const confidenceBar =
        getElement("confidenceBar");

    if (confidenceBar) {

        confidenceBar.style.width =
            Math.max(
                0,
                Math.min(100, result.overall)
            ) + "%";
    }


    const grade =
        getElement("grade");

    if (grade) {

        grade.textContent =
            result.grade;

        grade.classList.remove(
            "grade-aplus"
        );

        if (result.grade === "A+") {

            grade.classList.add(
                "grade-aplus"
            );
        }
    }


    const decision =
        getElement("decision");

    if (decision) {

        decision.classList.remove(
            "trade",
            "wait",
            "selective",
            "no-trade"
        );

        decision.classList.add(
            result.decision.decision === "TRADE"
                ? "trade"
                : result.decision.decision === "WAIT"
                    ? "wait"
                    : result.decision.decision === "SELECTIVE"
                        ? "selective"
                        : "no-trade"
        );

        const decisionText =
            Array.from(decision.childNodes)
                .find(node => node.nodeType === 3);

        if (decisionText) {

            decisionText.textContent =
                "\n                                " +
                result.decision.decision +
                "\n\n                            ";
        }
    }


    const decisionReason =
        getElement("decisionReason");

    if (decisionReason) {

        decisionReason.innerHTML =
            result.decision.reason
                .map(reason => "• " + reason)
                .join("<br>");
    }
}


/* =========================================================
   UPDATE CHECKLIST
   ========================================================= */

function updateChecklist() {

    updateStrategyModeUI();

    const selections =
        getChecklistSelections();

    const filters =
        getMandatoryFilters();

    if (typeof evaluateSetup !== "function") {

        throw new Error(
            "evaluateSetup() is not available. Check scoring.js load order."
        );
    }

    const result =
        evaluateSetup(
            selections,
            filters
        );

    latestEvaluation = result;
    updateAllChecklistPositionSizing();

    /* =====================================================
       STANDARD SCORE DISPLAY
       ===================================================== */

    if (getElement("checklistSetupScore")) {
        getElement("checklistSetupScore").textContent =
            result.setup.total;
    }

    if (getElement("checklistEntryScore")) {
        getElement("checklistEntryScore").textContent =
            result.entry.total;
    }

    if (getElement("liveSetup")) {
        getElement("liveSetup").textContent =
            result.setup.total;
    }

    if (getElement("liveEntry")) {
        getElement("liveEntry").textContent =
            result.entry.total;
    }

    if (getElement("liveOverall")) {
        getElement("liveOverall").textContent =
            result.overall;
    }

    if (getElement("liveGrade")) {
        getElement("liveGrade").textContent =
            result.grade;
    }

    const updateStrategyBar = (id, value, max) => {
        const el = getElement(id);
        if (el) {
            el.style.width =
                Math.max(0, Math.min(100, (Number(value) / max) * 100)) + "%";
        }
    };

    /* =====================================================
       TREND SCORE DISPLAY
       ===================================================== */

    if (result.strategy === "TREND") {
        setText("trendRegimeScore", result.sections.regime);
        setText("trendHTFScore", result.sections.htf);
        setText("trendPullbackScore", result.sections.pullback);
        setText("trendEntryScore", result.sections.entry);
        setText("trendRiskScore", result.sections.risk);

        updateStrategyBar("trendRegimeBar", result.sections.regime, 20);
        updateStrategyBar("trendHTFBar", result.sections.htf, 20);
        updateStrategyBar("trendPullbackBar", result.sections.pullback, 20);
        updateStrategyBar("trendEntryBar", result.sections.entry, 25);
        updateStrategyBar("trendRiskBar", result.sections.risk, 15);

        setText("trendLiveRegime", result.sections.regime);
        setText("trendLiveHTF", result.sections.htf);
        setText("trendLivePullback", result.sections.pullback);
        setText("trendLiveEntry", result.sections.entry);
        setText("trendLiveRisk", result.sections.risk);
        setText("trendLiveOverall", result.overall);
        setText("trendLiveGrade", result.grade);
        setText("trendLiveProbability", result.confidence.range);

        const trendDecision = getElement("trendDecision");
        if (trendDecision) {
            trendDecision.textContent = result.decision.decision;
            trendDecision.className =
                "decision-badge " +
                (result.decision.decision === "TRADE"
                    ? "trade"
                    : result.decision.decision === "WAIT"
                        ? "selective"
                        : "no-trade");
        }

        const trendReason = getElement("trendReason");
        if (trendReason) {
            trendReason.innerHTML =
                result.decision.reason.map(x => `<div>${x}</div>`).join("");
        }

        const badge = getElement("trendStateBadge");
        if (badge) {
            badge.textContent =
                result.decision.decision === "TRADE"
                    ? "TRADE READY"
                    : result.decision.decision === "WAIT"
                        ? "WAIT"
                        : "FILTERED";
            badge.className =
                "filter-status " +
                (result.decision.decision === "TRADE"
                    ? "passed"
                    : result.decision.decision === "WAIT"
                        ? "pending"
                        : "failed");
        }
    }

    /* =====================================================
       VOLATILITY SCORE DISPLAY
       ===================================================== */

    if (result.strategy === "VOLATILITY") {
        const vol = result.sections;
        setText("volRegimeScore", vol.regime);
        setText("volHTFScore", vol.htf);
        setText("volExpansionScore", vol.expansion);
        setText("volEntryScore", vol.entry);
        setText("volRiskScore", vol.risk);
        updateStrategyBar("volRegimeBar", vol.regime, 20);
        updateStrategyBar("volHTFBar", vol.htf, 20);
        updateStrategyBar("volExpansionBar", vol.expansion, 20);
        updateStrategyBar("volEntryBar", vol.entry, 25);
        updateStrategyBar("volRiskBar", vol.risk, 15);
        setText("volLiveRegime", vol.regime);
        setText("volLiveHTF", vol.htf);
        setText("volLiveExpansion", vol.expansion);
        setText("volLiveEntry", vol.entry);
        setText("volLiveRisk", vol.risk);
        setText("volLiveOverall", result.overall);
        setText("volLiveGrade", result.grade);
        setText("volLiveSetup", result.setupType?.replace(/^V\d+ — /, "") || "—");
        setText("volLiveState", result.regimeState || "WAITING");
        setText("volLivePhase", result.volatilityPhase || "1. Compression");
        setText("volLiveConfidence", result.confidence?.band || "LOW");
        setText("volLiveRiskProfile", latestRiskResult ? latestRiskResult.finalRisk.toFixed(2) + "%" : "0.00%");

        const decision = getElement("volatilityDecision");
        if (decision) {
            decision.textContent = result.decision.decision;
            decision.className = "decision-badge " + (result.decision.decision === "TRADE" ? "trade" : result.decision.decision === "WAIT" ? "selective" : "no-trade");
        }
        const reason = getElement("volatilityReason");
        if (reason) reason.innerHTML = (result.decision.reason || []).map(x => "• " + x).join("<br>");
        const badge = getElement("volatilityStateBadge");
        if (badge) {
            badge.textContent = result.decision.decision === "TRADE" ? "TRADE READY" : result.decision.decision === "WAIT" ? "WAIT" : "FILTERED";
            badge.className = "filter-status " + (result.decision.decision === "TRADE" ? "passed" : result.decision.decision === "WAIT" ? "pending" : "failed");
        }
    }

    /* =====================================================
       SIDEWAYS SCORE DISPLAY
       ===================================================== */

    if (result.strategy === "SIDEWAYS") {

        const setText = (id, value) => {
            const el = getElement(id);
            if (el) el.textContent = value;
        };

        setText("sideMarketScore", result.sections.market);
        setText("sideLocationScore", result.sections.location);
        setText("sideLiquidityScore", result.sections.liquidity);
        setText("sideConfirmationScore", result.sections.confirmation);
        setText("sideRiskScore", result.sections.risk);

        updateStrategyBar("sideMarketBar", result.sections.market, 20);
        updateStrategyBar("sideLocationBar", result.sections.location, 20);
        updateStrategyBar("sideLiquidityBar", result.sections.liquidity, 20);
        updateStrategyBar("sideConfirmationBar", result.sections.confirmation, 20);
        updateStrategyBar("sideRiskBar", result.sections.risk, 20);

        setText("sideLiveMarket", result.sections.market);
        setText("sideLiveLocation", result.sections.location);
        setText("sideLiveLiquidity", result.sections.liquidity);
        setText("sideLiveConfirmation", result.sections.confirmation);
        setText("sideLiveRisk", result.sections.risk);
        setText("sideLiveOverall", result.overall);
        setText("sideLiveGrade", result.grade);
        setText(
            "sideLiveQuality",
            result.overall >= 90 ? "VERY HIGH" :
            result.overall >= 80 ? "HIGH" :
            result.overall >= 70 ? "MODERATE" :
            result.overall >= 60 ? "SELECTIVE" : "LOW"
        );

        const sideDecision = getElement("sidewaysDecision");

        if (sideDecision) {

            sideDecision.textContent =
                result.decision.label || result.decision.decision;

            sideDecision.classList.remove(
                "trade",
                "wait",
                "selective",
                "no-trade"
            );

            sideDecision.classList.add(
                result.decision.decision === "TRADE"
                    ? "trade"
                    : result.decision.decision === "WAIT"
                        ? "wait"
                        : result.decision.decision === "SELECTIVE"
                            ? "selective"
                            : "no-trade"
            );
        }

        const reason = getElement("sidewaysReason");

        if (reason) {
            const reasons = result.decision.reason || [];

            reason.innerHTML =
                reasons.length
                    ? reasons.map(x => "• " + x).join("<br>")
                    : "✓ All sideways conditions passed.";
        }

        const state = getElement("sidewaysStateBadge");

        if (state) {

            state.classList.remove("pending", "pass", "fail");

            if (result.mandatory.rangeInvalidated) {
                state.textContent = "RANGE INVALIDATED";
                state.classList.add("fail");
            } else if (result.decision.decision === "NO TRADE") {
                state.textContent = "FILTERED";
                state.classList.add("fail");
            } else {
                state.textContent = "RANGE VALID";
                state.classList.add("pass");
            }
        }
    }

    /* =====================================================
       REVERSAL DECISION
       ===================================================== */

    const decision =
        getElement("checklistDecision");

    if (decision) {

        decision.textContent =
            result.decision.decision;

        decision.classList.remove(
            "trade",
            "wait",
            "selective",
            "no-trade"
        );

        decision.classList.add(
            result.decision.decision === "TRADE"
                ? "trade"
                : result.decision.decision === "WAIT"
                    ? "wait"
                    : result.decision.decision === "SELECTIVE"
                        ? "selective"
                        : "no-trade"
        );
    }

    const mandatoryStatus =
        getElement("mandatoryStatus");

    if (mandatoryStatus) {

        mandatoryStatus.classList.remove(
            "pending",
            "pass",
            "fail"
        );

        if (result.mandatory.passed) {

            mandatoryStatus.textContent =
                "✓ ALL FILTERS PASSED";

            mandatoryStatus.classList.add("pass");

        } else {

            mandatoryStatus.textContent =
                "⚠ FILTER FAILURE";

            mandatoryStatus.classList.add("fail");
        }
    }

    const failureList =
        getElement("failureList");

    if (failureList) {

        const failures =
            result.mandatory.failures || [];

        const reasons =
            result.mandatory.waits || [];

        if (
            failures.length === 0 &&
            reasons.length === 0
        ) {

            failureList.textContent =
                "✓ All mandatory conditions passed. Setup is eligible for scoring-based decision.";

        } else {

            failureList.innerHTML =
                failures.concat(reasons)
                    .map(x => "⚠ " + x)
                    .join("<br>");
        }
    }

    updateDashboardFromEvaluation(result);

    updateRiskDisplay(result);

    return result;
}


/* =========================================================
   CHECKLIST EVENTS
   ========================================================= */



const checklistInputs = [

    "checkStrategyMode",

    "checkHTF",
    "checkLiquidity",
    "checkStructure",
    "checkOrderFlow",
    "checkVWAP",
    "checkEMA",
    "checkMFI",
    "checkCandle",
    "checkSession",

    "filterHTF",
    "filterLiquidity",
    "filterDisplacement",
    "filterStructure",
    "filterMidRange",

    "sideDirection",
    "sideMarketStructure",
    "sideEMA50",
    "sideEMA8",
    "sideVWAPState",
    "sideRangeBoundaries",
    "sideRangeDuration",
    "sidePriceLocation",
    "sideDistanceMid",
    "sideTargetSpace",
    "sideOppositeBoundary",
    "sideLiquidityPool",
    "sideLiquiditySweep",
    "sideSweepDepth",
    "sideReturnInside",
    "sideRejection",
    "sideCandle",
    "sideMicroStructure",
    "sideCVD",
    "sideMFI",
    "sideEMAConfirmation",
    "sideVWAPConfirmation",
    "sideVolume",
    "sideMomentum",
    "sideStopPlacement",
    "sideRRQuality",
    "sideRiskTargetSpace",
    "sideBreakoutRisk",
    "sideNewsRisk",
    "sideBreakoutStatus",
    "sideRetestStatus",
    "sideMomentumExpansion",

    /* VOLATILITY — all live-scored controls */
    "volState",
    "volatilityPhase",
    "volATRPercentile",
    "volATRExpansion",
    "volCandleRange",
    "volVolumeExpansion",
    "volHTFDirection",
    "volLiquidityLocation",
    "volLiquidityEvent",
    "volStructure",
    "volBreakoutQuality",
    "volDisplacement",
    "volEMAStack",
    "volVWAPAcceptance",
    "volRetest",
    "volSetupType",
    "volCVD",
    "volTriggerCandle",
    "volMicroBOS",
    "volParticipation",
    "volStopPlacement",
    "volRRQuality",
    "volEntryExtension",
    "volSpreadRisk",
    "volNewsRisk",

    /* TREND FOLLOWING — all live-scored controls */
    "trendDirection",
    "trendMarketRegime",
    "trendEMA50",
    "trendEMAStack",
    "trendADX",
    "trendVWAPRegime",
    "trendMaturity",
    "trendHTF",
    "trendHTFLocation",
    "trendLiquidityContext",
    "trendImpulse",
    "trendStructure",
    "trendPullback",
    "trendEMA8Retest",
    "trendOrderBlock",
    "trendValueLocation",
    "trendExtension",
    "trendEMA8Trigger",
    "trendCandle",
    "trendMicroBOS",
    "trendCVD",
    "trendMFI",
    "trendVolume",
    "trendSession",
    "trendMacro",
    "trendStopPlacement",
    "trendRRQuality",
    "trendTargetSpace",
    "trendATR",
    "trendNews",
    "trendEntryExtension"

];


checklistInputs.forEach(
    id => {

        const element =
            getElement(id);

        if (element) {

            element.addEventListener(
                "change",
                updateChecklist
            );

            element.addEventListener("change", () => {
                if (strategySelectionPage?.style.display !== "none") renderStrategySelection();
            });
        }

    }
);


/* =========================================================
   INITIALIZE
   ========================================================= */



if (getElement("checkStrategyMode")) {

    try {

        updateChecklist();

    } catch (error) {

        console.error(
            "Initial checklist scoring error:",
            error
        );

        /*
         * Keep the Risk Engine safe even if the
         * Checklist cannot be evaluated yet.
         */

        latestEvaluation = null;

        updateRiskDisplay(null);
    }
}


/* =========================================================
   TRADE JOURNAL
   ========================================================= */

const JOURNAL_STORAGE_KEY = "tradingOS.tradeJournal.v1";

function getJournalTrades() {

    try {
        const stored = localStorage.getItem(JOURNAL_STORAGE_KEY);
        const parsed = stored ? JSON.parse(stored) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        console.error("Unable to read journal history:", error);
        return [];
    }
}


function saveJournalTrades(trades) {

    localStorage.setItem(
        JOURNAL_STORAGE_KEY,
        JSON.stringify(trades)
    );
}


function formatJournalMoney(value) {

    const number = Number(value) || 0;

    return "$" + number.toFixed(2);
}


function getJournalActualRR() {

    const entry = Number(getElement("journalEntry")?.value);
    const stop = Number(getElement("journalStop")?.value);
    const target = Number(getElement("journalTakeProfit")?.value);
    const direction = getElement("journalDirection")?.value;

    if (!Number.isFinite(entry) || !Number.isFinite(stop) || !Number.isFinite(target)) {
        return latestRiskResult?.expectedRR || Number(rrInput?.value) || 0;
    }

    let riskDistance = 0;
    let rewardDistance = 0;

    if (direction === "Short") {
        riskDistance = stop - entry;
        rewardDistance = entry - target;
    } else {
        riskDistance = entry - stop;
        rewardDistance = target - entry;
    }

    if (riskDistance <= 0 || rewardDistance <= 0) {
        return latestRiskResult?.expectedRR || Number(rrInput?.value) || 0;
    }

    return Math.round((rewardDistance / riskDistance) * 100) / 100;
}


function setJournalDateTimeNow() {

    const field = getElement("journalDateTime");
    if (!field) return;

    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);

    field.value = local.toISOString().slice(0, 16);
}


function getCurrentJournalSystemSnapshot() {

    const selections = getChecklistSelections();
    const filters = getMandatoryFilters();

    return {
        setupScore: latestEvaluation?.setup?.total ?? 0,
        entryScore: latestEvaluation?.entry?.total ?? 0,
        overallScore: latestEvaluation?.overall ?? 0,
        grade: latestEvaluation?.grade ?? "F",
        decision: latestEvaluation?.decision?.decision ?? "NO TRADE",
        mandatoryPassed: latestEvaluation?.mandatory?.passed ?? false,
        selections,
        filters,
        maxRisk: Number(maxRiskInput?.value || 0),
        riskPercent: latestRiskResult?.finalRisk ?? 0,
        riskAmount: latestRiskResult?.riskAmount ?? 0,
        lotSize: latestRiskResult?.positionSize ?? 0,
        expectedRR: latestRiskResult?.expectedRR ?? (Number(rrInput?.value) || 0),
        pair: pairInput?.value || "EURUSD"
    };
}


function initializeJournalFormFromCurrentSetup() {

    const snapshot = getCurrentJournalSystemSnapshot();

    const pair = getElement("journalPair");
    const session = getElement("journalSession");

    if (pair) pair.value = snapshot.pair;

    if (session) {
        const currentSession = snapshot.selections.session;
        const option = Array.from(session.options).find(
            item => item.value === currentSession
        );
        session.value = option ? currentSession : "London";
    }

    const risk = getElement("journalRiskPercent");
    const amount = getElement("journalRiskAmount");
    const lots = getElement("journalLotSize");
    const rr = getElement("journalRR");

    if (risk) risk.textContent = snapshot.riskPercent.toFixed(2) + "%";
    if (amount) amount.textContent = formatJournalMoney(snapshot.riskAmount);
    if (lots) lots.textContent = Number(snapshot.lotSize || 0).toFixed(2);
    if (rr) rr.textContent = "1 : " + Number(snapshot.expectedRR || 0).toFixed(2).replace(/\.00$/, "");

    const setup = getElement("journalSetupScore");
    const entry = getElement("journalEntryScore");
    const overall = getElement("journalOverallScore");
    const grade = getElement("journalGrade");
    const decision = getElement("journalDecision");
    const topRisk = getElement("journalRisk");

    if (setup) setup.textContent = `${snapshot.setupScore}/80`;
    if (entry) entry.textContent = `${snapshot.entryScore}/20`;
    if (overall) overall.textContent = `${snapshot.overallScore}/100`;
    if (grade) grade.textContent = snapshot.grade;
    if (decision) decision.textContent = snapshot.decision;
    if (topRisk) topRisk.textContent = snapshot.riskPercent.toFixed(2) + "%";

    const snapshotContainer = getElement("journalSystemSnapshot");

    if (snapshotContainer) {
        snapshotContainer.innerHTML = [
            ["HTF LOCATION", snapshot.selections.htfLocation],
            ["LIQUIDITY", snapshot.selections.liquidity],
            ["MARKET STRUCTURE", snapshot.selections.marketStructure],
            ["ORDER FLOW / CVD", snapshot.selections.orderFlow],
            ["VWAP", snapshot.selections.vwap],
            ["EMA", snapshot.selections.ema],
            ["MFI", snapshot.selections.mfi],
            ["CANDLE", snapshot.selections.candle],
            ["SESSION", snapshot.selections.session],
            ["MANDATORY FILTERS", snapshot.mandatoryPassed ? "PASSED" : "FAILED"]
        ].map(([label, value]) => `
            <div class="journal-auto-item">
                <span>${label}</span>
                <strong>${escapeJournalHtml(value)}</strong>
            </div>
        `).join("");
    }

    updateJournalResultMetrics();
}


function escapeJournalHtml(value) {

    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


function updateJournalResultMetrics() {

    const pnl = Number(getElement("journalPnL")?.value) || 0;
    const result = getElement("journalResult")?.value;

    const winSize = result === "Win" ? Math.abs(pnl) : 0;
    const lossSize = result === "Loss" ? Math.abs(pnl) : 0;

    const winEl = getElement("journalWinSize");
    const lossEl = getElement("journalLossSize");

    if (winEl) winEl.textContent = formatJournalMoney(winSize);
    if (lossEl) lossEl.textContent = formatJournalMoney(lossSize);

    const rrEl = getElement("journalRR");
    const actualRR = getJournalActualRR();

    if (rrEl) {
        rrEl.textContent = "1 : " + Number(actualRR || 0).toFixed(2).replace(/\.00$/, "");
    }
}


function renderJournalHistory() {

    const trades = getJournalTrades();
    const body = getElement("journalHistoryBody");

    if (!body) return;

    if (!trades.length) {
        body.innerHTML = `
            <tr>
                <td colspan="11" class="journal-empty">No trades logged yet. Your first trade will appear here.</td>
            </tr>
        `;
    } else {
        body.innerHTML = trades.slice().reverse().map(trade => {
            const pnlClass = Number(trade.pnl) > 0 ? "journal-positive" : Number(trade.pnl) < 0 ? "journal-negative" : "";
            return `
                <tr>
                    <td>${escapeJournalHtml(new Date(trade.dateTime).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" }))}</td>
                    <td>${escapeJournalHtml(trade.pair)}</td>
                    <td>${escapeJournalHtml(trade.direction)}</td>
                    <td>${escapeJournalHtml(trade.result)}</td>
                    <td>${escapeJournalHtml(trade.grade)}</td>
                    <td>${trade.overallScore}/100</td>
                    <td>${Number(trade.riskPercent || 0).toFixed(2)}%</td>
                    <td>1 : ${Number(trade.rr || 0).toFixed(2).replace(/\.00$/, "")}</td>
                    <td class="${pnlClass}">${formatJournalMoney(trade.pnl)}</td>
                    <td>${escapeJournalHtml(trade.planAdherence)}/5</td>
                    <td><button type="button" class="journal-row-delete" data-journal-delete="${escapeJournalHtml(trade.id)}">×</button></td>
                </tr>
            `;
        }).join("");
    }

    const wins = trades.filter(t => t.result === "Win").length;
    const losses = trades.filter(t => t.result === "Loss").length;
    const breakeven = trades.filter(t => t.result === "Breakeven").length;
    const decisiveTrades = wins + losses;
    const winRate = decisiveTrades ? (wins / decisiveTrades) * 100 : 0;

    const countEl = getElement("journalTradeCount");
    const winEl = getElement("journalWinCount");
    const lossEl = getElement("journalLossCount");
    const beEl = getElement("journalBreakevenCount");
    const rateEl = getElement("journalWinRate");

    if (countEl) countEl.textContent = trades.length;
    if (winEl) winEl.textContent = wins;
    if (lossEl) lossEl.textContent = losses;
    if (beEl) beEl.textContent = breakeven;
    if (rateEl) rateEl.textContent = winRate.toFixed(1) + "%";
}


function clearJournalForm() {

    const form = getElement("tradeJournalForm");
    if (form) form.reset();

    setJournalDateTimeNow();

    const result = getElement("journalResult");
    if (result) result.value = "Win";

    const adherence = getElement("planAdherence");
    if (adherence) adherence.value = "3";

    initializeJournalFormFromCurrentSetup();
}


function handleJournalSubmit(event) {

    event.preventDefault();

    const snapshot = getCurrentJournalSystemSnapshot();
    const pnl = Number(getElement("journalPnL")?.value) || 0;
    const result = getElement("journalResult")?.value || "Breakeven";
    const rr = getJournalActualRR();

    const trade = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        dateTime: getElement("journalDateTime")?.value || new Date().toISOString(),
        pair: getElement("journalPair")?.value || snapshot.pair,
        direction: getElement("journalDirection")?.value || "Long",
        session: getElement("journalSession")?.value || snapshot.selections.session,
        entry: getElement("journalEntry")?.value || "",
        stopLoss: getElement("journalStop")?.value || "",
        takeProfit: getElement("journalTakeProfit")?.value || "",
        exit: getElement("journalExit")?.value || "",
        lotSize: snapshot.lotSize,
        riskPercent: snapshot.riskPercent,
        riskAmount: snapshot.riskAmount,
        rr,
        result,
        pnl,
        winSize: result === "Win" ? Math.abs(pnl) : 0,
        lossSize: result === "Loss" ? Math.abs(pnl) : 0,
        planAdherence: Number(getElement("planAdherence")?.value || 3),
        systemCompliant: getElement("systemCompliant")?.value || "Yes",
        emotionEntry: getElement("emotionEntry")?.value || "Calm",
        emotionLoser: getElement("emotionLoser")?.value || "Not applicable",
        emotionWinner: getElement("emotionWinner")?.value || "Not applicable",
        emotionExit: getElement("emotionExit")?.value || "Neutral",
        mentalBetter: getElement("mentalBetter")?.value || "",
        technicalBetter: getElement("technicalBetter")?.value || "",
        whatLearned: getElement("whatLearned")?.value || "",
        setupScore: snapshot.setupScore,
        entryScore: snapshot.entryScore,
        overallScore: snapshot.overallScore,
        grade: snapshot.grade,
        decision: snapshot.decision,
        mandatoryPassed: snapshot.mandatoryPassed,
        checklist: snapshot.selections,
        filters: snapshot.filters
    };

    const trades = getJournalTrades();
    trades.push(trade);
    saveJournalTrades(trades);

    renderJournalHistory();
    renderAnalytics();

    const status = getElement("journalSaveStatus");
    if (status) {
        status.textContent = "✓ TRADE SAVED LOCALLY";
        status.classList.add("saved");
        setTimeout(() => {
            status.textContent = "LOCAL • SAVED IN BROWSER";
            status.classList.remove("saved");
        }, 2500);
    }

    clearJournalForm();
}


function refreshJournalFromCurrentSetup() {

    try {
        updateChecklist();
    } catch (error) {
        console.error("Journal refresh error:", error);
    }

    initializeJournalFormFromCurrentSetup();
    renderJournalSnapshot();
}


function renderJournalSnapshot() {
    initializeJournalFormFromCurrentSetup();
    renderJournalHistory();
}


const journalForm = getElement("tradeJournalForm");
if (journalForm) {
    journalForm.addEventListener("submit", handleJournalSubmit);
}


["journalPnL", "journalResult", "journalEntry", "journalStop", "journalTakeProfit", "journalDirection"].forEach(id => {
    const field = getElement(id);
    if (field) {
        field.addEventListener("input", updateJournalResultMetrics);
        field.addEventListener("change", updateJournalResultMetrics);
    }
});


const journalRefreshBtn = getElement("journalRefreshBtn");
if (journalRefreshBtn) {
    journalRefreshBtn.addEventListener("click", refreshJournalFromCurrentSetup);
}


const journalClearBtn = getElement("journalClearBtn");
if (journalClearBtn) {
    journalClearBtn.addEventListener("click", clearJournalForm);
}


const journalClearHistoryBtn = getElement("journalClearHistoryBtn");
if (journalClearHistoryBtn) {
    journalClearHistoryBtn.addEventListener("click", () => {
        if (!confirm("Clear all locally stored journal trades? This cannot be undone.")) {
            return;
        }
        localStorage.removeItem(JOURNAL_STORAGE_KEY);
        renderJournalHistory();
        renderAnalytics();
    });
}


const journalHistoryBody = getElement("journalHistoryBody");
if (journalHistoryBody) {
    journalHistoryBody.addEventListener("click", event => {
        const button = event.target.closest("[data-journal-delete]");
        if (!button) return;

        const id = button.getAttribute("data-journal-delete");
        const trades = getJournalTrades().filter(trade => trade.id !== id);
        saveJournalTrades(trades);
        renderJournalHistory();
        renderAnalytics();
    });
}


setJournalDateTimeNow();
renderJournalHistory();


/* =========================================================
   ANALYTICS ENGINE v0.3.0
   Reads the same local journal used by the Trade Journal.
   No external libraries or server required.
   ========================================================= */

function analyticsMoney(value) {
    const n = Number(value) || 0;
    return (n < 0 ? "-" : "") + "$" + Math.abs(n).toFixed(2);
}

function analyticsPct(value) {
    return (Number(value) || 0).toFixed(1) + "%";
}

function analyticsWinRate(trades) {
    const wins = trades.filter(t => t.result === "Win").length;
    const losses = trades.filter(t => t.result === "Loss").length;
    const decisive = wins + losses;
    return decisive ? (wins / decisive) * 100 : 0;
}

function analyticsGroup(trades, key) {
    const groups = {};
    trades.forEach(trade => {
        const value = String(trade[key] ?? "Unknown");
        if (!groups[value]) groups[value] = [];
        groups[value].push(trade);
    });
    return groups;
}

function analyticsGroupStats(trades) {
    const wins = trades.filter(t => t.result === "Win").length;
    const losses = trades.filter(t => t.result === "Loss").length;
    const pnl = trades.reduce((sum, t) => sum + (Number(t.pnl) || 0), 0);
    const grossWin = trades.reduce((sum, t) => sum + (Number(t.winSize) || 0), 0);
    const grossLoss = trades.reduce((sum, t) => sum + (Number(t.lossSize) || 0), 0);
    const avgR = trades.length ? trades.reduce((sum, t) => {
        const risk = Number(t.riskAmount) || 0;
        return sum + (risk > 0 ? (Number(t.pnl) || 0) / risk : 0);
    }, 0) / trades.length : 0;
    return { count: trades.length, wins, losses, winRate: analyticsWinRate(trades), pnl, grossWin, grossLoss, avgR };
}

function renderAnalyticsBreakdown(elementId, groups, emptyText) {
    const el = getElement(elementId);
    if (!el) return;
    const entries = Object.entries(groups).sort((a,b) => b[1].length - a[1].length);
    if (!entries.length) {
        el.innerHTML = `<div class="analytics-empty">${emptyText}</div>`;
        return;
    }
    el.innerHTML = entries.map(([name, rows]) => {
        const st = analyticsGroupStats(rows);
        const pnlClass = st.pnl > 0 ? "journal-positive" : st.pnl < 0 ? "journal-negative" : "";
        return `<div class="analytics-breakdown-row">
            <div class="analytics-breakdown-main"><strong>${escapeJournalHtml(name)}</strong><span>${st.count} trade${st.count === 1 ? "" : "s"}</span></div>
            <div class="analytics-breakdown-metrics"><span>${st.wins}W / ${st.losses}L</span><strong>${analyticsPct(st.winRate)}</strong><strong class="${pnlClass}">${analyticsMoney(st.pnl)}</strong></div>
        </div>`;
    }).join("");
}

function renderAnalyticsEquity(trades) {
    const chart = getElement("analyticsEquityChart");
    const status = getElement("analyticsEquityStatus");
    if (!chart) return;
    if (!trades.length) {
        chart.innerHTML = `<div class="analytics-empty">Log trades to build your equity curve.</div>`;
        if (status) status.textContent = "NO DATA";
        return;
    }
    const ordered = trades.slice().sort((a,b) => new Date(a.dateTime) - new Date(b.dateTime));
    let equity = 0;
    const points = ordered.map(t => equity += Number(t.pnl) || 0);
    const min = Math.min(0, ...points);
    const max = Math.max(0, ...points);
    const range = max - min || 1;
    chart.innerHTML = `<div class="equity-axis"><span>${analyticsMoney(max)}</span><span>${analyticsMoney(min)}</span></div><div class="equity-bars">${points.map((value, i) => {
        const height = Math.max(4, Math.abs(value - 0) / range * 100);
        const positive = value >= 0;
        const left = ((i + 0.5) / points.length) * 100;
        const top = positive ? (max - value) / range * 100 : (max / range) * 100;
        return `<div class="equity-point ${positive ? "positive" : "negative"}" style="left:${left}%;top:${top}%;height:${height}%" title="Trade ${i+1}: ${analyticsMoney(value)}"></div>`;
    }).join("")}</div><div class="equity-zero"></div><div class="equity-labels"><span>1</span><span>${points.length}</span></div>`;
    if (status) status.textContent = `${ordered.length} TRADES`;
}

function setAnalyticsBar(id, percent) {
    const el = getElement(id);
    if (el) el.style.width = Math.max(0, Math.min(100, Number(percent) || 0)) + "%";
}

function renderAnalyticsDiagnostics(trades, stats) {
    const el = getElement("analyticsDiagnostics");
    if (!el) return;
    if (!trades.length) {
        el.innerHTML = `<div class="analytics-empty">No diagnostics available until trades are journaled.</div>`;
        return;
    }
    const compliant = trades.filter(t => t.systemCompliant === "Yes");
    const nonCompliant = trades.filter(t => t.systemCompliant !== "Yes");
    const bestGrade = Object.entries(analyticsGroup(trades, "grade")).map(([g, rows]) => ({g, st: analyticsGroupStats(rows)})).sort((a,b) => b.st.winRate - a.st.winRate)[0];
    const bestPair = Object.entries(analyticsGroup(trades, "pair")).map(([g, rows]) => ({g, st: analyticsGroupStats(rows)})).sort((a,b) => b.st.avgR - a.st.avgR)[0];
    const bestSession = Object.entries(analyticsGroup(trades, "session")).map(([g, rows]) => ({g, st: analyticsGroupStats(rows)})).sort((a,b) => b.st.winRate - a.st.winRate)[0];
    const diagnostics = [
        ["SYSTEM COMPLIANCE", compliant.length ? `${analyticsPct(analyticsWinRate(compliant))} win rate across ${compliant.length} compliant trades` : "No compliant trades logged yet"],
        ["BEST GRADE SAMPLE", bestGrade ? `${bestGrade.g}: ${analyticsPct(bestGrade.st.winRate)} win rate (${bestGrade.st.count} trades)` : "Not enough data"],
        ["BEST PAIR BY AVG R", bestPair ? `${bestPair.g}: ${bestPair.st.avgR.toFixed(2)}R average (${bestPair.st.count} trades)` : "Not enough data"],
        ["BEST SESSION SAMPLE", bestSession ? `${bestSession.g}: ${analyticsPct(bestSession.st.winRate)} win rate (${bestSession.st.count} trades)` : "Not enough data"],
        ["AVG WIN / AVG LOSS", `${analyticsMoney(stats.grossWin / Math.max(1, stats.wins))} / ${analyticsMoney(stats.grossLoss / Math.max(1, stats.losses))}`]
    ];
    el.innerHTML = diagnostics.map(([label, value]) => `<div class="analytics-diagnostic"><span>${label}</span><strong>${escapeJournalHtml(value)}</strong></div>`).join("");
}

function renderAnalyticsPsychology(trades) {
    const el = getElement("analyticsPsychology");
    if (!el) return;
    if (!trades.length) { el.innerHTML = `<div class="analytics-empty">No psychology data yet.</div>`; return; }
    const emotions = {};
    trades.forEach(t => {
        const emotion = t.emotionEntry || "Unknown";
        if (!emotions[emotion]) emotions[emotion] = [];
        emotions[emotion].push(t);
    });
    const entries = Object.entries(emotions).sort((a,b) => b[1].length - a[1].length).slice(0, 8);
    el.innerHTML = entries.map(([emotion, rows]) => {
        const st = analyticsGroupStats(rows);
        return `<div class="analytics-breakdown-row"><div class="analytics-breakdown-main"><strong>${escapeJournalHtml(emotion)}</strong><span>${rows.length} entry state${rows.length === 1 ? "" : "s"}</span></div><div class="analytics-breakdown-metrics"><strong>${analyticsPct(st.winRate)}</strong><strong>${st.avgR.toFixed(2)}R</strong></div></div>`;
    }).join("");
}

function renderAnalytics() {
    const trades = getJournalTrades();
    const stats = analyticsGroupStats(trades);
    const totalEl = getElement("analyticsTotalTrades");
    if (totalEl) totalEl.textContent = stats.count;
    const wrEl = getElement("analyticsWinRate");
    if (wrEl) wrEl.textContent = analyticsPct(stats.winRate);
    const wlEl = getElement("analyticsWinLoss");
    if (wlEl) wlEl.textContent = `${stats.wins}W / ${stats.losses}L / ${trades.filter(t => t.result === "Breakeven").length}BE`;
    const pnlEl = getElement("analyticsNetPnL");
    if (pnlEl) { pnlEl.textContent = analyticsMoney(stats.pnl); pnlEl.classList.toggle("journal-positive", stats.pnl > 0); pnlEl.classList.toggle("journal-negative", stats.pnl < 0); }
    const pf = stats.grossLoss > 0 ? stats.grossWin / stats.grossLoss : (stats.grossWin > 0 ? Infinity : 0);
    const pfEl = getElement("analyticsProfitFactor"); if (pfEl) pfEl.textContent = Number.isFinite(pf) ? pf.toFixed(2) : "∞";
    const expEl = getElement("analyticsExpectancy"); if (expEl) expEl.textContent = stats.avgR.toFixed(2) + "R";
    let peak = 0, equity = 0, maxDD = 0;
    trades.slice().sort((a,b) => new Date(a.dateTime) - new Date(b.dateTime)).forEach(t => { equity += Number(t.pnl) || 0; peak = Math.max(peak, equity); maxDD = Math.max(maxDD, peak - equity); });
    const ddEl = getElement("analyticsMaxDrawdown"); if (ddEl) ddEl.textContent = analyticsMoney(maxDD);
    const periodEl = getElement("analyticsTradePeriod");
    if (periodEl) {
        if (!trades.length) periodEl.textContent = "No journal data yet";
        else { const dates = trades.map(t => new Date(t.dateTime)).filter(d => !Number.isNaN(d.getTime())).sort((a,b)=>a-b); periodEl.textContent = dates.length > 1 ? `${dates[0].toLocaleDateString("en-IN")} → ${dates[dates.length-1].toLocaleDateString("en-IN")}` : dates[0].toLocaleDateString("en-IN"); }
    }
    const avgAdherence = trades.length ? trades.reduce((s,t)=>s+(Number(t.planAdherence)||0),0)/trades.length : 0;
    const avgOverall = trades.length ? trades.reduce((s,t)=>s+(Number(t.overallScore)||0),0)/trades.length : 0;
    const compliant = trades.filter(t=>t.systemCompliant === "Yes");
    const nonCompliant = trades.filter(t=>t.systemCompliant !== "Yes");
    getElement("analyticsAdherence")?.replaceChildren(document.createTextNode(avgAdherence.toFixed(1)+" / 5"));
    getElement("analyticsCompliantWinRate")?.replaceChildren(document.createTextNode(analyticsPct(analyticsWinRate(compliant))));
    getElement("analyticsNonCompliantWinRate")?.replaceChildren(document.createTextNode(analyticsPct(analyticsWinRate(nonCompliant))));
    getElement("analyticsAvgOverall")?.replaceChildren(document.createTextNode(avgOverall.toFixed(1)+" / 100"));
    setAnalyticsBar("analyticsAdherenceBar", avgAdherence/5*100);
    setAnalyticsBar("analyticsCompliantWinBar", analyticsWinRate(compliant));
    setAnalyticsBar("analyticsNonCompliantWinBar", analyticsWinRate(nonCompliant));
    setAnalyticsBar("analyticsAvgOverallBar", avgOverall);
    renderAnalyticsEquity(trades);
    renderAnalyticsBreakdown("analyticsGradeTable", analyticsGroup(trades, "grade"), "No grade data yet.");
    renderAnalyticsBreakdown("analyticsPairTable", analyticsGroup(trades, "pair"), "No pair data yet.");
    renderAnalyticsBreakdown("analyticsSessionTable", analyticsGroup(trades, "session"), "No session data yet.");
    const scoreGroups = { "Setup ≥70": trades.filter(t=>(Number(t.setupScore)||0)>=70), "Setup 60–69": trades.filter(t=>{const x=Number(t.setupScore)||0;return x>=60&&x<70;}), "Setup <60": trades.filter(t=>(Number(t.setupScore)||0)<60), "Entry ≥14": trades.filter(t=>(Number(t.entryScore)||0)>=14), "Entry <14": trades.filter(t=>(Number(t.entryScore)||0)<14) };
    renderAnalyticsBreakdown("analyticsScoreBands", scoreGroups, "No score data yet.");
    renderAnalyticsPsychology(trades);
    renderAnalyticsDiagnostics(trades, stats);
}

function exportJournalCSV() {
    const trades = getJournalTrades();
    if (!trades.length) { alert("No journal trades to export yet."); return; }
    const headers = ["DateTime","Pair","Direction","Session","Entry","StopLoss","TakeProfit","Exit","LotSize","RiskPercent","RiskAmount","RR","Result","PnL","WinSize","LossSize","PlanAdherence","SystemCompliant","EmotionEntry","EmotionLoser","EmotionWinner","EmotionExit","MentalBetter","TechnicalBetter","WhatLearned","SetupScore","EntryScore","OverallScore","Grade","Decision","MandatoryPassed"];
    const esc = value => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const rows = trades.map(t => headers.map(h => esc(t[h.charAt(0).toLowerCase()+h.slice(1)])).join(","));
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], {type:"text/csv;charset=utf-8;"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href=url; a.download=`TradingOS_Journal_${new Date().toISOString().slice(0,10)}.csv`; a.click(); URL.revokeObjectURL(url);
}

getElement("analyticsRefreshBtn")?.addEventListener("click", renderAnalytics);
getElement("analyticsExportBtn")?.addEventListener("click", exportJournalCSV);

/* =========================================================
   TRADING OS v0.8 — TOP→BOTTOM STRATEGY SELECTION CONTROLLER
   This layer intentionally leaves all existing strategy
   checklist modules/scoring intact for backtesting.
   ========================================================= */

function strategyName(mode) {
    return window.TradingOSStrategySelector?.NAMES?.[mode] || mode || "—";
}

function getEvaluationForStrategy(mode) {
    if (!mode || typeof evaluateSetup !== "function") return null;
    try {
        return evaluateSetup(
            getStrategySelectionsForMode(mode),
            getStrategyFiltersForMode(mode)
        );
    } catch (error) {
        console.error("Selected strategy evaluation error:", error);
        return null;
    }
}

function selectorBand(score, complete) {
    if (!complete) return "WAITING FOR INPUTS";
    if (score >= 85) return "VERY STRONG";
    if (score >= 75) return "STRONG";
    if (score >= 70) return "VALID";
    if (score >= 60) return "SELECTIVE";
    return "WEAK";
}

function renderSelectorHistorical(mode, score) {
    const id = "selectorHistoricalCalibration";
    let el = document.getElementById(id);
    if (!el) return;
    const trades = getJournalTrades().filter(t =>
        (t.result === "Win" || t.result === "Loss") &&
        t.checklist?.strategyMode === mode
    );
    if (!trades.length) {
        el.innerHTML = `<div class="analytics-empty">No closed ${strategyName(mode)} trades yet. Historical calibration will activate as journal data accumulates.</div>`;
        return;
    }
    const wins = trades.filter(t => t.result === "Win").length;
    const winRate = wins / trades.length * 100;
    const avgR = trades.reduce((sum, t) => {
        const risk = Number(t.riskAmount || 0);
        if (risk > 0) return sum + ((Number(t.pnl) || 0) / risk);
        return sum + (t.result === "Win" ? Number(t.rr || 0) : -1);
    }, 0) / trades.length;
    const status = trades.length >= 30 ? "CALIBRATED SAMPLE" : "INSUFFICIENT SAMPLE";
    el.innerHTML = `
        <div class="historical-summary-grid">
            <div><span>STRATEGY</span><strong>${strategyName(mode)}</strong><small>Confirmed strategy</small></div>
            <div><span>SAMPLE</span><strong>${trades.length}</strong><small>${status}</small></div>
            <div><span>HISTORICAL WIN RATE</span><strong>${winRate.toFixed(1)}%</strong><small>Descriptive only</small></div>
            <div><span>AVERAGE R</span><strong>${avgR >= 0 ? "+" : ""}${avgR.toFixed(2)}R</strong><small>Closed trades</small></div>
        </div>
        <div class="historical-note">Current Strategy Fit score: ${Number(score || 0)}/100. Historical results never override the deterministic Strategy Selector in v1.</div>`;
}

function updateSelectorHandoff() {
    const selector = document.getElementById("selectorConfirmedStrategy");
    const dashboardSelector = document.getElementById("confirmedStrategyDashboard");
    const mode = selector?.value || dashboardSelector?.value || "";
    if (selector && selector.value !== mode) selector.value = mode;
    if (dashboardSelector && dashboardSelector.value !== mode) dashboardSelector.value = mode;

    setText("handoffStrategy", mode ? strategyName(mode) : "—");
    const result = getEvaluationForStrategy(mode);
    if (!result) {
        setText("handoffSetup", "—");
        setText("handoffEntry", "—");
        setText("handoffOverall", "—");
        setText("handoffGrade", "—");
        setText("handoffDecision", "—");
        return null;
    }
    setText("handoffSetup", `${result.setup.total}`);
    setText("handoffEntry", `${result.entry.total}`);
    setText("handoffOverall", `${result.overall}`);
    setText("handoffGrade", result.grade);
    setText("handoffDecision", result.decision?.decision || "WAIT");
    return result;
}

function updateManualOverrideUI(recommendation) {
    const confirmed = document.getElementById("selectorConfirmedStrategy")?.value || document.getElementById("confirmedStrategyDashboard")?.value || "";
    const notice = document.getElementById("selectorOverrideNotice");
    const active = Boolean(confirmed && recommendation && confirmed !== recommendation);
    if (notice) {
        notice.classList.toggle("hidden", !active);
        notice.textContent = active
            ? `⚠ MANUAL STRATEGY OVERRIDE — System suggested ${strategyName(recommendation)}, you confirmed ${strategyName(confirmed)}.`
            : "⚠ MANUAL STRATEGY OVERRIDE ACTIVE";
    }
    const dashSuggestion = document.getElementById("dashboardStrategySuggestion");
    if (dashSuggestion) {
        dashSuggestion.textContent = recommendation
            ? `System suggestion: ${strategyName(recommendation)}`
            : "System suggestion: —";
    }
}

function setConfirmedStrategyUI(mode, syncChecklist = true) {
    if (!mode) return;
    const selector = document.getElementById("selectorConfirmedStrategy");
    const dashboardSelector = document.getElementById("confirmedStrategyDashboard");
    if (selector) selector.value = mode;
    if (dashboardSelector) dashboardSelector.value = mode;
    if (window.TradingOSStrategySelector) window.TradingOSStrategySelector.setConfirmedStrategy(mode);
    if (syncChecklist) {
        const checklistSelector = document.getElementById("checkStrategyMode");
        if (checklistSelector) checklistSelector.value = mode;
        try { updateChecklist(); } catch (e) { console.error(e); }
    }
    updateSelectorHandoff();
    updateManualOverrideUI(window.TradingOSStrategySelector?.latest?.recommendation || "");
}

function renderStrategySelection() {
    const engine = window.TradingOSStrategySelector;
    if (!engine) return;
    const result = engine.render();
    const completeCount = Object.values(result.values).filter(Boolean).length;
    setText("selectorCompleteness", `${completeCount} / 14 COMPLETE`);
    // The Regime Engine pill is the actionable outcome, not an internal
    // diagnostic state. It must always agree with the recommendation: a
    // strategy name when a strategy is selected, otherwise NO TRADE.
    const regimePill = !result.complete
        ? "INCOMPLETE"
        : result.recommendation === "WAIT"
            ? "NO TRADE"
            : strategyName(result.recommendation).toUpperCase();
    setText("selectorStatePill", regimePill);

    const modeToId = { TREND: "selectorScoreTREND", REVERSAL: "selectorScoreREVERSAL", SIDEWAYS: "selectorScoreSIDEWAYS", VOLATILITY: "selectorScoreVOLATILITY" };
    const bandIds = { TREND: "selectorBandTREND", REVERSAL: "selectorBandREVERSAL", SIDEWAYS: "selectorBandSIDEWAYS", VOLATILITY: "selectorBandVOLATILITY" };
    const rankIds = { TREND: "selectorRankTREND", REVERSAL: "selectorRankREVERSAL", SIDEWAYS: "selectorRankSIDEWAYS", VOLATILITY: "selectorRankVOLATILITY" };
    const barIds = { TREND: "selectorBarTREND", REVERSAL: "selectorBarREVERSAL", SIDEWAYS: "selectorBarSIDEWAYS", VOLATILITY: "selectorBarVOLATILITY" };
    const cardIds = { TREND: "selectorCardTREND", REVERSAL: "selectorCardREVERSAL", SIDEWAYS: "selectorCardSIDEWAYS", VOLATILITY: "selectorCardVOLATILITY" };

    result.ranked.forEach((item, index) => {
        setText(modeToId[item.mode], item.score);
        setText(bandIds[item.mode], selectorBand(item.score, result.complete));
        setText(rankIds[item.mode], `#${index + 1}`);
        const bar = document.getElementById(barIds[item.mode]);
        if (bar) bar.style.width = `${item.score}%`;
        const card = document.getElementById(cardIds[item.mode]);
        if (card) {
            card.classList.remove("selector-primary", "selector-secondary", "selector-conflict");
            if (result.complete && item.mode === result.primary.mode) card.classList.add("selector-primary");
            if (result.complete && item.mode === result.secondary.mode) card.classList.add("selector-secondary");
            if (result.state === "REGIME CONFLICT" && (item.mode === result.primary.mode || item.mode === result.secondary.mode)) card.classList.add("selector-conflict");
        }
    });

    const recommendation = result.recommendation;
    const recommendationLabel = recommendation === "WAIT" ? "WAIT" : strategyName(recommendation);
    setText("selectorRecommendedStrategy", recommendationLabel);
    setText("selectorRecommendedScore", result.complete && recommendation !== "WAIT"
        ? `${result.scores[recommendation]}/100 · ${selectorBand(result.scores[recommendation], true)}`
        : result.complete ? "No high-confidence strategy selected." : "Complete all 14 inputs.");
    setText("selectorRecommendedConfidence", result.confidence);

    const reasonEl = document.getElementById("selectorRecommendationReason");
    if (reasonEl) {
        if (!result.complete) {
            reasonEl.innerHTML = "<span>Complete all 14 market-diagnosis inputs to activate the regime recommendation.</span>";
        } else if (recommendation === "WAIT") {
            const why = result.state === "REGIME CONFLICT"
                ? `Top two regimes are only ${result.gap} points apart. Wait for confirmation rather than forcing a strategy.`
                : "No strategy reached the minimum 70/100 regime-fit threshold.";
            reasonEl.innerHTML = `<span>⚠ ${why}</span>`;
        } else {
            const factors = result.topReasons.map(x => `<span>• ${x.label}: ${x.value}</span>`).join("");
            const interactions = result.interactionReasons.slice(0, 3).map(x => `<span>• ${x}</span>`).join("");
            reasonEl.innerHTML = `${factors}${interactions}`;
        }
    }

    // Keep recommendation visible on Dashboard without auto-confirming it.
    updateManualOverrideUI(recommendation !== "WAIT" ? recommendation : "");

    const storedConfirmed = engine.getConfirmedStrategy();
    if (storedConfirmed) {
        const selector = document.getElementById("selectorConfirmedStrategy");
        const dashboardSelector = document.getElementById("confirmedStrategyDashboard");
        if (selector) selector.value = storedConfirmed;
        if (dashboardSelector) dashboardSelector.value = storedConfirmed;
    }
    updateSelectorHandoff();
    renderSelectorHistorical(storedConfirmed || (recommendation !== "WAIT" ? recommendation : ""), recommendation !== "WAIT" ? result.scores[recommendation] : 0);
}

function updateRiskDisplay(evaluation = latestEvaluation) {
    if (!window.TradingOSRiskEngine?.calculateRiskEngine) return null;

    const capital = Number(document.getElementById("capital")?.value || 0) || 0;
    const maxRisk = Math.min(10, Math.max(0, Number(document.getElementById("maxRisk")?.value || 0.5) || 0));
    const stopLoss = Number(document.getElementById("stopLoss")?.value || 0) || 0;
    const rr = Number(document.getElementById("rr")?.value || 0) || 0;
    const pair = document.getElementById("pair")?.value || "EURUSD";
    const mode = document.getElementById("confirmedStrategyDashboard")?.value || window.TradingOSStrategySelector?.getConfirmedStrategy?.() || "";
    const selectedEvaluation = mode ? getEvaluationForStrategy(mode) : null;
    const effective = selectedEvaluation || null;

    const overall = effective && Number.isFinite(Number(effective.overall)) ? Number(effective.overall) : 0;
    const grade = effective?.grade || "F";
    const decision = effective?.decision?.decision || "NO TRADE";
    const takeProfit = stopLoss > 0 && rr > 0 ? stopLoss * rr : 0;

    let context = {};
    const s = effective?.selections || {};
    if (mode === "TREND") context = { strategy:"TREND", highATR:["High","Extreme"].includes(s.atr), againstHTFTrend:s.htfTrend === "Opposing", trendLate:["Late","Exhausted"].includes(s.maturity), entryChasing:["Chasing","Late"].includes(s.entryExtension), macroConflict:s.macro === "Conflict" };
    if (mode === "SIDEWAYS") context = { strategy:"SIDEWAYS", rangeBreakoutRisk:["Moderate","High"].includes(s.breakoutRisk), rangeInvalidated:s.breakoutStatus === "Expansion Breakout" || (s.breakoutStatus === "Strong Close" && s.momentumExpansion === "Strong"), entryChasing:s.priceLocation === "Mid Range", poorRR:s.rrQuality === "<2.0" };
    if (mode === "VOLATILITY") context = { strategy:"VOLATILITY", volatilityPhase:s.volatilityPhase, volatilityState:s.volState, extremeVolatility:s.volState === "Extreme", volatilityEntryLate:["Late","Chasing"].includes(s.entryExtension), entryChasing:s.entryExtension === "Chasing", spreadAbnormal:s.spreadRisk === "Abnormal", liquidityQuality:s.liquidityEvent === "None" };
    if (mode === "REVERSAL") context = { strategy:"REVERSAL", againstHTFTrend:false };

    const result = window.TradingOSRiskEngine.calculateRiskEngine({ capital, pair, stopLoss, takeProfit, grade, decision, maxRisk, dailyRiskUsed:0, context });
    latestRiskResult = result;

    setText("riskStrategy", mode ? strategyName(mode) : "—");
    setText("riskPercent", result.finalRisk.toFixed(2) + "%");
    setText("riskAmount", "$" + result.riskAmount.toFixed(2));
    setText("lotSize", result.positionSize.toFixed(2));
    setText("riskAllocation", Math.round((result.gradeAllocation || 0) * 100) + "%");
    setText("expectedRR", "1 : " + rr);

    // Dashboard score cards follow the confirmed strategy, not an unrelated checklist.
    if (effective) updateDashboardFromEvaluation(effective, true);
    updateAllChecklistPositionSizing();
    return result;
}

function updateDashboardFromEvaluation(result, skipRisk = false) {
    if (!result) return;
    setText("overallScore", result.overall);
    setText("setupScore", result.setup.total);
    setText("entryScore", result.entry.total);
    setText("setupMax", result.setup.maximum ?? 60);
    setText("entryMax", result.entry.maximum ?? 40);
    setText("confidence", result.overall);
    setText("confidenceLabel", result.overall >= 85 ? "HIGH CONFIDENCE" : result.overall >= 70 ? "MODERATE CONFIDENCE" : "LOW CONFIDENCE");
    const confidenceBar = document.getElementById("confidenceBar");
    if (confidenceBar) confidenceBar.style.width = `${Math.max(0, Math.min(100, result.overall))}%`;
    const grade = document.getElementById("grade");
    if (grade) {
        grade.textContent = result.grade;
        grade.classList.toggle("grade-aplus", result.grade === "A+");
    }
    const decision = document.getElementById("decision");
    if (decision) {
        decision.classList.remove("trade","wait","selective","no-trade");
        decision.classList.add(result.decision.decision === "TRADE" ? "trade" : result.decision.decision === "WAIT" ? "wait" : result.decision.decision === "SELECTIVE" ? "selective" : "no-trade");
        const textNode = Array.from(decision.childNodes).find(node => node.nodeType === 3);
        if (textNode) textNode.textContent = `\n                                ${result.decision.decision}\n\n                            `;
    }
    const reason = document.getElementById("decisionReason");
    if (reason) {
        const mode = result.strategy || result.strategyMode || "REVERSAL";
        reason.innerHTML = `<strong>${strategyName(mode)} · ${result.grade} · ${result.overall}/100</strong><br>` + (result.decision.reason || []).map(x => "• " + x).join("<br>");
    }
    if (!skipRisk) updateRiskDisplay(result);
}

function refreshRiskFromInputs() {
    updateRiskDisplay(latestEvaluation);
}

// Selector field events.
function bindStrategySelectorEvents() {
    const engine = window.TradingOSStrategySelector;
    if (!engine) return;
    engine.load();
    const fields = Object.values(engine.FIELD_IDS || {});
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (el && !el.dataset.selectorBound) {
            el.dataset.selectorBound = "1";
            el.addEventListener("change", () => renderStrategySelection());
        }
    });

    const selector = document.getElementById("selectorConfirmedStrategy");
    const dashboardSelector = document.getElementById("confirmedStrategyDashboard");
    const confirm = mode => setConfirmedStrategyUI(mode, true);
    if (selector && !selector.dataset.bound) { selector.dataset.bound = "1"; selector.addEventListener("change", e => confirm(e.target.value)); }
    if (dashboardSelector && !dashboardSelector.dataset.bound) { dashboardSelector.dataset.bound = "1"; dashboardSelector.addEventListener("change", e => confirm(e.target.value)); }

    const open = document.getElementById("selectorOpenChecklist");
    if (open && !open.dataset.bound) {
        open.dataset.bound = "1";
        open.addEventListener("click", () => {
            const mode = document.getElementById("selectorConfirmedStrategy")?.value || document.getElementById("confirmedStrategyDashboard")?.value;
            if (!mode) { alert("Please confirm a strategy first."); return; }
            setConfirmedStrategyUI(mode, true);
            showChecklist();
        });
    }
}

window.addEventListener("tradingos:strategy-selector-updated", () => {
    const recommendation = window.TradingOSStrategySelector?.latest?.recommendation || "";
    updateManualOverrideUI(recommendation === "WAIT" ? "" : recommendation);
    updateRiskDisplay(latestEvaluation);
});

window.addEventListener("tradingos:strategy-confirmed", event => {
    const mode = event.detail?.mode;
    if (mode) {
        document.getElementById("selectorConfirmedStrategy")?.setAttribute("data-confirmed", mode);
        document.getElementById("confirmedStrategyDashboard")?.setAttribute("data-confirmed", mode);
        updateSelectorHandoff();
        updateManualOverrideUI(window.TradingOSStrategySelector?.latest?.recommendation || "");
        updateRiskDisplay(getEvaluationForStrategy(mode));
    }
});

// Rebind risk inputs to the new strategy-aware controller.
["capital","maxRisk","stopLoss","rr","pair"].forEach(id => {
    const el = document.getElementById(id);
    if (el && !el.dataset.riskV2Bound) {
        el.dataset.riskV2Bound = "1";
        el.addEventListener(id === "rr" || id === "pair" ? "change" : "input", refreshRiskFromInputs);
    }
});

bindStrategySelectorEvents();
try { renderStrategySelection(); } catch (error) { console.error("Strategy Selector initialization error:", error); }
try { updateSelectorHandoff(); updateRiskDisplay(latestEvaluation); } catch (error) { console.error("Strategy-aware risk initialization error:", error); }

/* =========================================================
   JOURNAL CONTEXT — strategy confirmation + override audit
   ========================================================= */
function getCurrentJournalSystemSnapshot() {
    const selections = getChecklistSelections();
    const filters = getMandatoryFilters();
    const confirmedStrategy = document.getElementById("confirmedStrategyDashboard")?.value || window.TradingOSStrategySelector?.getConfirmedStrategy?.() || getStrategyMode();
    const suggestedStrategy = window.TradingOSStrategySelector?.latest?.recommendation || "";
    const confirmedEvaluation = getEvaluationForStrategy(confirmedStrategy) || latestEvaluation;
    const risk = latestRiskResult || { finalRisk:0, riskAmount:0, positionSize:0, expectedRR:Number(rrInput?.value)||0 };
    return {
        setupScore: confirmedEvaluation?.setup?.total ?? 0,
        entryScore: confirmedEvaluation?.entry?.total ?? 0,
        overallScore: confirmedEvaluation?.overall ?? 0,
        grade: confirmedEvaluation?.grade ?? "F",
        decision: confirmedEvaluation?.decision?.decision ?? "NO TRADE",
        mandatoryPassed: confirmedEvaluation?.mandatory?.passed ?? false,
        selections: confirmedEvaluation?.selections || selections,
        filters: confirmedEvaluation?.mandatory || filters,
        maxRisk: Number(maxRiskInput?.value || 0),
        riskPercent: risk.finalRisk ?? 0,
        riskAmount: risk.riskAmount ?? 0,
        lotSize: risk.positionSize ?? 0,
        expectedRR: risk.expectedRR ?? (Number(rrInput?.value) || 0),
        pair: pairInput?.value || "EURUSD",
        strategyMode: confirmedStrategy,
        strategyName: strategyName(confirmedStrategy),
        suggestedStrategy,
        strategyFitScore: suggestedStrategy && window.TradingOSStrategySelector?.latest?.scores ? Number(window.TradingOSStrategySelector.latest.scores[suggestedStrategy] || 0) : 0,
        manualStrategyOverride: Boolean(suggestedStrategy && confirmedStrategy && suggestedStrategy !== confirmedStrategy)
    };
}

function handleJournalSubmit(event) {
    event.preventDefault();
    const snapshot = getCurrentJournalSystemSnapshot();
    const pnl = Number(getElement("journalPnL")?.value) || 0;
    const result = getElement("journalResult")?.value || "Breakeven";
    const rr = getJournalActualRR();
    const trade = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        dateTime: getElement("journalDateTime")?.value || new Date().toISOString(),
        pair: getElement("journalPair")?.value || snapshot.pair,
        direction: getElement("journalDirection")?.value || "Long",
        session: getElement("journalSession")?.value || snapshot.selections.session,
        entry: getElement("journalEntry")?.value || "",
        stopLoss: getElement("journalStop")?.value || "",
        takeProfit: getElement("journalTakeProfit")?.value || "",
        exit: getElement("journalExit")?.value || "",
        lotSize: snapshot.lotSize,
        riskPercent: snapshot.riskPercent,
        riskAmount: snapshot.riskAmount,
        rr,
        result,
        pnl,
        winSize: result === "Win" ? Math.abs(pnl) : 0,
        lossSize: result === "Loss" ? Math.abs(pnl) : 0,
        planAdherence: Number(getElement("planAdherence")?.value || 3),
        systemCompliant: getElement("systemCompliant")?.value || "Yes",
        emotionEntry: getElement("emotionEntry")?.value || "Calm",
        emotionLoser: getElement("emotionLoser")?.value || "Not applicable",
        emotionWinner: getElement("emotionWinner")?.value || "Not applicable",
        emotionExit: getElement("emotionExit")?.value || "Neutral",
        mentalBetter: getElement("mentalBetter")?.value || "",
        technicalBetter: getElement("technicalBetter")?.value || "",
        whatLearned: getElement("whatLearned")?.value || "",
        setupScore: snapshot.setupScore,
        entryScore: snapshot.entryScore,
        overallScore: snapshot.overallScore,
        grade: snapshot.grade,
        decision: snapshot.decision,
        mandatoryPassed: snapshot.mandatoryPassed,
        checklist: snapshot.selections,
        filters: snapshot.filters,
        strategyMode: snapshot.strategyMode,
        strategyName: snapshot.strategyName,
        strategyFitScore: snapshot.strategyFitScore,
        suggestedStrategy: snapshot.suggestedStrategy,
        manualStrategyOverride: snapshot.manualStrategyOverride
    };
    const trades = getJournalTrades();
    trades.push(trade);
    saveJournalTrades(trades);
    renderJournalHistory();
    renderAnalytics();
    const status = getElement("journalSaveStatus");
    if (status) {
        status.textContent = "✓ TRADE SAVED LOCALLY";
        status.classList.add("saved");
        setTimeout(() => { status.textContent = "LOCAL • SAVED IN BROWSER"; status.classList.remove("saved"); }, 2500);
    }
    clearJournalForm();
}
