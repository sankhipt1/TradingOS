/* =========================================================
   TRADING OS
   Risk Engine v0.1.0

   Purpose:
   - Convert setup grade into suggested risk %
   - Calculate risk amount
   - Apply risk modifiers
   - Calculate approximate position size
   - Calculate daily risk remaining
   - Calculate expected R:R

   IMPORTANT:
   Position sizing is approximate for instruments whose
   broker contract specifications may differ.
   ========================================================= */


/* =========================================================
   1. RISK CONFIGURATION
   ========================================================= */

const RISK_CONFIG = {

    /*
     * User-defined max risk is supplied per trade from the UI.
     * This is intentionally NOT hard-coded to 1%.
     */
    maxRiskPerTrade: Infinity,

    /* Maximum total daily risk */
    dailyRiskLimit: 2.00,

    /* Minimum acceptable R:R */
    minimumRR: 1.50,

    /* Maximum position size */
    maxPositionSize: Infinity,

    /* Grade → allocation of the user's Max Risk */
    gradeRiskAllocation: {
        "A+": 1.00,
        "A": 1.00,
        "B": 0.75,
        "C": 0.50,
        "D": 0.00,
        "F": 0.00
    }

};


/* =========================================================
   2. INSTRUMENT SPECIFICATIONS
   =========================================================

   These are approximate defaults.

   IMPORTANT:
   CFD / commodity / index / crypto contract sizes vary
   between brokers.

   We will later make these editable from the Risk Engine UI.
   ========================================================= */

const INSTRUMENT_CONFIG = {

    EURUSD: {

        type: "forex",

        pipSize: 0.0001,

        /* USD value of 1 pip for 1 standard lot */
        pipValuePerLot: 10

    },


    USDJPY: {

        type: "forex",

        pipSize: 0.01,

        /*
         * Approximate USD pip value.
         *
         * This is based on an approximate USDJPY price.
         * We will later allow live/current price input.
         */
        pipValuePerLot: 6.70

    },


    XAUUSD: {

        type: "metal",

        /*
         * Approximate:
         * $1 price movement × 1 lot = $100
         *
         * Broker specifications may differ.
         */
        valuePerPriceUnitPerLot: 100,

        pointSize: 0.01

    },


    US30: {

        type: "index",

        /*
         * Approximate CFD assumption:
         * 1 point × 1 lot = $1
         *
         * Broker specifications may differ.
         */
        valuePerPointPerLot: 1,

        pointSize: 1

    },


    USOUSD: {

        type: "oil",

        /*
         * Approximate CFD assumption.
         *
         * Broker specifications may differ.
         */
        valuePerPriceUnitPerLot: 100,

        pointSize: 0.01

    },


    ETHUSD: {

        type: "crypto",

        /*
         * Approximate:
         * $1 price movement × 1 lot = $1
         *
         * Broker specifications vary significantly.
         */
        valuePerPriceUnitPerLot: 1,

        pointSize: 0.01

    }

};


/* =========================================================
   3. GRADE → BASE RISK
   ========================================================= */

function getGradeRiskAllocation(grade) {
    return RISK_CONFIG.gradeRiskAllocation[grade] ?? 0;
}

function getBaseRiskFromGrade(grade, maxRisk = 0) {
    const allocation = getGradeRiskAllocation(grade);
    return Math.max(0, Number(maxRisk) || 0) * allocation;
}



/* =========================================================
   4. RISK MODIFIERS
   =========================================================

   Modifiers are multipliers.

   Example:

   Base risk = 1.00%

   Against HTF trend:
   0.75 multiplier

   Final:
   1.00 × 0.75 = 0.75%
   ========================================================= */

function calculateRiskModifier(context = {}) {

    let modifier = 1.00;

    const reasons = [];


    /* -----------------------------------------
       Against HTF / Daily trend
       ----------------------------------------- */

    if (context.againstHTFTrend === true) {

        modifier *= 0.75;

        reasons.push(
            "Risk reduced 25%: trading against HTF trend"
        );

    }


    /* -----------------------------------------
       Low liquidity session
       ----------------------------------------- */

    if (context.lowLiquidity === true) {

        modifier *= 0.75;

        reasons.push(
            "Risk reduced 25%: low-liquidity session"
        );

    }


    /* -----------------------------------------
       Major news approaching
       ----------------------------------------- */

    if (context.majorNewsApproaching === true) {

        modifier *= 0.50;

        reasons.push(
            "Risk reduced 50%: major news approaching"
        );

    }


    /* -----------------------------------------
       Extremely high ATR / volatility
       ----------------------------------------- */

    if (context.highATR === true && context.strategy !== "VOLATILITY") {

        modifier *= 0.75;

        reasons.push(
            "Risk reduced 25%: unusually high volatility"
        );

    }


    /* -----------------------------------------
       Strong macro conflict
       ----------------------------------------- */

    if (context.macroConflict === true) {

        modifier *= 0.75;

        reasons.push(
            "Risk reduced 25%: macro bias conflict"
        );

    }


    /* -----------------------------------------
       Trend-following late / mature trend
       ----------------------------------------- */

    if (context.trendLate === true) {

        modifier *= 0.75;

        reasons.push(
            "Risk reduced 25%: trend is late / mature"
        );

    }


    /* -----------------------------------------
       Volatility strategy risk controls
       ----------------------------------------- */

    if (context.strategy === "VOLATILITY") {
        if (context.volatilityPhase === "1. Compression") {
            modifier *= 0;
            reasons.push("Risk reduced to 0%: volatility is still in compression");
        }
        if (context.volatilityPhase === "6. Exhaustion") {
            modifier *= 0;
            reasons.push("Risk reduced to 0%: volatility phase is exhaustion");
        }
        if (context.volatilityPhase === "5. Continuation") {
            modifier *= 0.85;
            reasons.push("Risk reduced 15%: continuation phase requires protection against late entry");
        }
        if (context.volatilityState === "High Volatility") {
            modifier *= 0.85;
            reasons.push("Risk reduced 15%: high volatility regime");
        }
        if (context.volatilityState === "Extreme" || context.extremeVolatility === true) {
            modifier *= 0;
            reasons.push("Risk reduced to 0%: extreme volatility");
        }
        if (context.volatilityEntryLate === true) {
            modifier *= 0.85;
            reasons.push("Risk reduced 15%: volatility entry is late");
        }
        if (context.spreadAbnormal === true) {
            modifier *= 0;
            reasons.push("Risk reduced to 0%: abnormal spread / execution");
        }
        if (context.liquidityQuality === true) {
            modifier *= 0.60;
            reasons.push("Risk reduced 40%: weak liquidity event");
        }
    }


    /* -----------------------------------------
       Chasing entry
       ----------------------------------------- */

    if (context.entryChasing === true) {

        modifier *= 0.50;

        reasons.push(
            "Risk reduced 50%: entry is extended / chasing"
        );

    }

    /* Sideways / range-specific risk controls */
    if (context.rangeBreakoutRisk === true) {
        modifier *= 0.75;
        reasons.push(
            "Risk reduced 25%: elevated range-breakout risk"
        );
    }

    if (context.rangeInvalidated === true) {
        modifier *= 0;
        reasons.push(
            "Risk reduced to 0%: range structure invalidated"
        );
    }

    if (context.poorRR === true) {
        modifier *= 0;
        reasons.push(
            "Risk reduced to 0%: R:R below strategy minimum"
        );
    }


    return {

        modifier,

        reasons

    };

}


/* =========================================================
   5. CALCULATE SUGGESTED RISK
   ========================================================= */

function calculateSuggestedRisk({

    grade,

    decision,

    maxRisk = 0,

    context = {}

}) {

    /*
     * WAIT / NO TRADE = ZERO RISK
     */

    if (
        decision === "WAIT" ||
        decision === "NO TRADE"
    ) {

        return {

            baseRisk: 0,

            modifier: 0,

            suggestedRisk: 0,

            reasons: [
                `${decision} setup — no risk allocated`
            ]

        };

    }


    /*
     * Get grade-based risk
     */

    const maxRiskInput = Math.max(0, Number(maxRisk) || 0);
    const allocation = getGradeRiskAllocation(grade);
    const baseRisk = getBaseRiskFromGrade(grade, maxRiskInput);


    /*
     * Apply contextual modifiers
     */

    const riskModifier = calculateRiskModifier(context);


    let suggestedRisk =
        baseRisk * riskModifier.modifier;


    /*
     * Never exceed global maximum
     */

    suggestedRisk = Math.min(
        suggestedRisk,
        maxRiskInput
    );


    /*
     * Round to 2 decimals
     */

    suggestedRisk =
        Math.round(suggestedRisk * 100) / 100;


    return {

        baseRisk,

        maxRisk: maxRiskInput,

        gradeAllocation: allocation,

        modifier: riskModifier.modifier,

        suggestedRisk,

        reasons: riskModifier.reasons

    };

}


/* =========================================================
   6. RISK AMOUNT
   ========================================================= */

function calculateRiskAmount(
    capital,
    riskPercent
) {

    if (
        !Number.isFinite(capital) ||
        capital <= 0
    ) {

        return 0;

    }


    if (
        !Number.isFinite(riskPercent) ||
        riskPercent <= 0
    ) {

        return 0;

    }


    return (
        capital *
        (riskPercent / 100)
    );

}


/* =========================================================
   7. POSITION SIZE — FOREX
   ========================================================= */

function calculateForexPositionSize(
    riskAmount,
    stopLossPips,
    pipValuePerLot
) {

    if (
        riskAmount <= 0 ||
        stopLossPips <= 0 ||
        pipValuePerLot <= 0
    ) {

        return 0;

    }


    const lots =
        riskAmount /
        (
            stopLossPips *
            pipValuePerLot
        );


    return lots;

}


/* =========================================================
   8. POSITION SIZE — PRICE-BASED INSTRUMENTS
   ========================================================= */

function calculatePriceBasedPositionSize(
    riskAmount,
    stopLossDistance,
    valuePerPriceUnitPerLot
) {

    if (
        riskAmount <= 0 ||
        stopLossDistance <= 0 ||
        valuePerPriceUnitPerLot <= 0
    ) {

        return 0;

    }


    const lots =
        riskAmount /
        (
            stopLossDistance *
            valuePerPriceUnitPerLot
        );


    return lots;

}


/* =========================================================
   9. POSITION SIZE ENGINE
   ========================================================= */

function calculatePositionSize({

    pair,

    riskAmount,

    stopLoss

}) {

    const instrument =
        INSTRUMENT_CONFIG[pair];


    if (!instrument) {

        return {

            positionSize: 0,

            unit: "lot",

            error: `Unsupported instrument: ${pair}`

        };

    }


    /*
     * FOREX
     */

    if (instrument.type === "forex") {

        const lots =
            calculateForexPositionSize(
                riskAmount,
                stopLoss,
                instrument.pipValuePerLot
            );


        return {

            positionSize:
                Math.round(lots * 100) / 100,

            unit: "lots",

            error: null

        };

    }


    /*
     * XAUUSD / USOUSD / ETHUSD
     */

    if (
        instrument.type === "metal" ||
        instrument.type === "oil" ||
        instrument.type === "crypto"
    ) {

        const lots =
            calculatePriceBasedPositionSize(
                riskAmount,
                stopLoss,
                instrument.valuePerPriceUnitPerLot
            );


        return {

            positionSize:
                Math.round(lots * 100) / 100,

            unit: "lots",

            error: null

        };

    }


    /*
     * INDEX
     */

    if (instrument.type === "index") {

        const lots =
            calculatePriceBasedPositionSize(
                riskAmount,
                stopLoss,
                instrument.valuePerPointPerLot
            );


        return {

            positionSize:
                Math.round(lots * 100) / 100,

            unit: "lots",

            error: null

        };

    }


    return {

        positionSize: 0,

        unit: "lots",

        error: "Unable to calculate position size"

    };

}


/* =========================================================
   10. DAILY RISK
   ========================================================= */

function calculateDailyRiskRemaining(
    dailyRiskUsed
) {

    const used =
        Number(dailyRiskUsed) || 0;


    const remaining =
        Math.max(
            0,
            RISK_CONFIG.dailyRiskLimit - used
        );


    return {

        limit: RISK_CONFIG.dailyRiskLimit,

        used,

        remaining:
            Math.round(remaining * 100) / 100

    };

}


/* =========================================================
   11. EXPECTED R:R
   ========================================================= */

function calculateExpectedRR(
    stopLoss,
    takeProfit
) {

    if (
        !Number.isFinite(stopLoss) ||
        !Number.isFinite(takeProfit) ||
        stopLoss <= 0 ||
        takeProfit <= 0
    ) {

        return 0;

    }


    return (
        Math.round(
            (takeProfit / stopLoss) * 100
        ) / 100
    );

}


/* =========================================================
   12. R:R VALIDATION
   ========================================================= */

function evaluateRiskReward(
    expectedRR
) {

    if (
        expectedRR < RISK_CONFIG.minimumRR
    ) {

        return {

            acceptable: false,

            message:
                `R:R below minimum ${RISK_CONFIG.minimumRR}:1`

        };

    }


    return {

        acceptable: true,

        message:
            `R:R acceptable at ${expectedRR}:1`

    };

}


/* =========================================================
   13. MASTER RISK ENGINE
   ========================================================= */

function calculateRiskEngine({

    capital,

    pair,

    stopLoss,

    takeProfit = 0,

    grade,

    decision,

    maxRisk = 0.5,

    dailyRiskUsed = 0,

    context = {}

}) {

    /*
     * -----------------------------------------
     * 1. DAILY RISK
     * -----------------------------------------
     */

    const dailyRisk =
        calculateDailyRiskRemaining(
            dailyRiskUsed
        );


    /*
     * -----------------------------------------
     * 2. SUGGESTED RISK
     * -----------------------------------------
     */

    const risk =
        calculateSuggestedRisk({

            grade,

            decision,

            maxRisk,

            context

        });


    /*
     * -----------------------------------------
     * 3. DO NOT EXCEED DAILY RISK
     * -----------------------------------------
     */

    let finalRisk =
        Math.min(
            risk.suggestedRisk,
            dailyRisk.remaining
        );


    /*
     * Round
     */

    finalRisk =
        Math.round(
            finalRisk * 100
        ) / 100;


    /*
     * -----------------------------------------
     * 4. RISK AMOUNT
     * -----------------------------------------
     */

    const riskAmount =
        calculateRiskAmount(
            capital,
            finalRisk
        );


    /*
     * -----------------------------------------
     * 5. POSITION SIZE
     * -----------------------------------------
     */

    const position =
        calculatePositionSize({

            pair,

            riskAmount,

            stopLoss

        });


    /*
     * -----------------------------------------
     * 6. EXPECTED R:R
     * -----------------------------------------
     */

    const expectedRR =
        calculateExpectedRR(
            stopLoss,
            takeProfit
        );


    /*
     * -----------------------------------------
     * 7. R:R VALIDATION
     * -----------------------------------------
     */

    const rrEvaluation =
        evaluateRiskReward(
            expectedRR
        );


    /*
     * -----------------------------------------
     * 8. FINAL RESULT
     * -----------------------------------------
     */

    return {

        capital,

        pair,

        stopLoss,

        takeProfit,

        grade,

        decision,

        maxRisk:
            risk.maxRisk,

        gradeAllocation:
            risk.gradeAllocation,

        baseRisk:
            risk.baseRisk,

        riskModifier:
            risk.modifier,

        suggestedRisk:
            risk.suggestedRisk,

        finalRisk,

        riskAmount,

        positionSize:
            position.positionSize,

        positionUnit:
            position.unit,

        expectedRR,

        rrAcceptable:
            rrEvaluation.acceptable,

        rrMessage:
            rrEvaluation.message,

        dailyRiskLimit:
            dailyRisk.limit,

        dailyRiskUsed:
            dailyRisk.used,

        dailyRiskRemaining:
            dailyRisk.remaining,

        riskReasons:
            risk.reasons,

        positionError:
            position.error

    };

}


/* =========================================================
   14. GLOBAL API
   =========================================================

   This makes the engine available to script.js later.
   ========================================================= */

window.TradingOSRiskEngine = {

    config:
        RISK_CONFIG,

    instruments:
        INSTRUMENT_CONFIG,

    getBaseRiskFromGrade,

    getGradeRiskAllocation,

    calculateRiskModifier,

    calculateSuggestedRisk,

    calculateRiskAmount,

    calculatePositionSize,

    calculateDailyRiskRemaining,

    calculateExpectedRR,

    evaluateRiskReward,

    calculateRiskEngine

};


/* =========================================================
   15. DEVELOPMENT TEST
   =========================================================

   Run:

   testRiskEngine()

   from browser console.
   ========================================================= */

function testRiskEngine() {

    console.log(
        "========================================"
    );

    console.log(
        "TRADING OS RISK ENGINE TEST"
    );

    console.log(
        "========================================"
    );


    const result =
        calculateRiskEngine({

            capital: 10000,

            pair: "EURUSD",

            stopLoss: 20,

            takeProfit: 40,

            grade: "A",

            decision: "TRADE",

            dailyRiskUsed: 0,

            context: {}

        });


    console.log(
        "Capital:",
        result.capital
    );

    console.log(
        "Pair:",
        result.pair
    );

    console.log(
        "Grade:",
        result.grade
    );

    console.log(
        "Decision:",
        result.decision
    );

    console.log(
        "Suggested Risk:",
        result.suggestedRisk + "%"
    );

    console.log(
        "Risk Amount:",
        "$" + result.riskAmount
    );

    console.log(
        "Stop Loss:",
        result.stopLoss
    );

    console.log(
        "Approx Position:",
        result.positionSize,
        result.positionUnit
    );

    console.log(
        "Expected R:R:",
        result.expectedRR
    );

    console.log(
        "Daily Risk Remaining:",
        result.dailyRiskRemaining + "%"
    );

    console.log(
        "========================================"
    );


    return result;

}

window.testRiskEngine = testRiskEngine;