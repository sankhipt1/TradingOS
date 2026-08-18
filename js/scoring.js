/* =========================================================
   TRADING OS
   MULTI-REGIME SCORING ENGINE
   v0.4.0

   Purpose:
   - Score Setup Quality /80
   - Score Entry Quality /20
   - Validate mandatory conditions
   - Determine grade
   - Determine trade eligibility

   IMPORTANT:
   Score = confluence quality.
   Score is NOT a statistical probability of winning.
   ========================================================= */


/* =========================================================
   1. SCORING DATABASE
   ========================================================= */


/* -------------------------
   HTF LOCATION — 20 POINTS
   ------------------------- */

const HTF_LOCATION = {

    "None": 0,

    "Mid-range": 0,

    "Minor Intraday S/R": 5,

    "Daily S/R": 10,

    "Previous Day High/Low": 12,

    "Previous Week High/Low": 14,

    "Daily Supply/Demand": 15,

    "Weekly Supply/Demand": 18,

    "Major HTF Liquidity + HTF Zone": 20

};


/* -------------------------
   LIQUIDITY — 20 POINTS
   ------------------------- */

const LIQUIDITY = {

    "None": 0,

    "Internal Liquidity": 5,

    "Previous Candle": 7,

    "Minor Swing Liquidity": 9,

    "PDH/PDL Sweep": 12,

    "Equal High/Low Sweep": 14,

    "Asian Range Sweep": 15,

    "London/NY Liquidity Sweep": 16,

    "Weekly High/Low Sweep": 18,

    "Major External Liquidity Sweep": 20

};


/* -------------------------
   MARKET STRUCTURE — 20
   ------------------------- */

const MARKET_STRUCTURE = {

    "No Structure Shift": 0,

    "Weak BOS": 5,

    "Strong BOS": 10,

    "CHOCH": 12,

    "Strong CHOCH": 15,

    "Displacement + BOS": 17,

    "Displacement + CHOCH": 18,

    "Major Displacement + CHOCH/BOS": 20

};


/* -------------------------
   ORDER FLOW / CVD — 20
   ------------------------- */

const ORDER_FLOW = {

    "No Confirmation": 0,

    "CVD Neutral": 4,

    "Volume Confirmation": 7,

    "CVD Trend Confirmation": 9,

    "CVD Divergence": 12,

    "Absorption": 14,

    "Delta Shift": 15,

    "CVD Divergence + Absorption": 18,

    "CVD Divergence + Absorption + Displacement": 20

};


/* =========================================================
   ENTRY QUALITY — 20 POINTS
   ========================================================= */


/* -------------------------
   VWAP — 5
   ------------------------- */

const VWAP = {

    "No Confirmation": 0,

    "Price Near VWAP": 1,

    "VWAP Rejection": 2,

    "VWAP Retest": 3,

    "VWAP Reclaim": 4,

    "VWAP Reclaim/Rejection + Displacement": 5

};


/* -------------------------
   EMA — 5
   ------------------------- */

const EMA = {

    "No Alignment": 0,

    "5/8 Alignment": 2,

    "3/5 Alignment": 2,

    "3/5/8 Alignment": 3,

    "EMA Reclaim": 4,

    "EMA Alignment + VWAP Confirmation": 5

};


/* -------------------------
   MFI — 4
   ------------------------- */

const MFI = {

    "Neutral": 0,

    "Momentum Confirmation": 1,

    "Oversold/Overbought": 2,

    "MFI Divergence": 3,

    "Divergence + Momentum Shift": 4

};


/* -------------------------
   CANDLE — 3
   ------------------------- */

const CANDLE = {

    "None": 0,

    "Rejection Wick": 1,

    "Pin Bar": 1,

    "Engulfing Candle": 2,

    "Strong Displacement Candle": 2,

    "Engulfing + Displacement": 3

};


/* -------------------------
   SESSION — 3
   ------------------------- */

const SESSION = {

    "Low Liquidity": 0,

    "Asia": 1,

    "London": 2,

    "New York": 2,

    "London/NY Overlap": 3

};


/* =========================================================
   2. MASTER SCORE DATABASE
   ========================================================= */

const SCORE_DATABASE = {

    setup: {

        htfLocation: HTF_LOCATION,

        liquidity: LIQUIDITY,

        marketStructure: MARKET_STRUCTURE,

        orderFlow: ORDER_FLOW

    },

    entry: {

        vwap: VWAP,

        ema: EMA,

        mfi: MFI,

        candle: CANDLE,

        session: SESSION

    }

};


/* =========================================================
   3. GET SCORE
   ========================================================= */

function getScore(category, factor, selection) {

    if (!SCORE_DATABASE[category]) {

        console.warn(
            `Unknown score category: ${category}`
        );

        return 0;

    }

    if (!SCORE_DATABASE[category][factor]) {

        console.warn(
            `Unknown factor: ${factor}`
        );

        return 0;

    }

    const database =
        SCORE_DATABASE[category][factor];

    return database[selection] ?? 0;

}


/* =========================================================
   4. SETUP SCORE
   ========================================================= */

function calculateSetupScore(selection) {

    const htf =
        getScore(
            "setup",
            "htfLocation",
            selection.htfLocation
        );

    const liquidity =
        getScore(
            "setup",
            "liquidity",
            selection.liquidity
        );

    const structure =
        getScore(
            "setup",
            "marketStructure",
            selection.marketStructure
        );

    const orderFlow =
        getScore(
            "setup",
            "orderFlow",
            selection.orderFlow
        );

    const total =
        htf +
        liquidity +
        structure +
        orderFlow;

    return {

        htf: htf,

        liquidity: liquidity,

        structure: structure,

        orderFlow: orderFlow,

        total: total,

        maximum: 80

    };
}


/* =========================================================
   5. ENTRY SCORE
   ========================================================= */

function calculateEntryScore(selection) {

    const vwap =
        getScore(
            "entry",
            "vwap",
            selection.vwap
        );

    const ema =
        getScore(
            "entry",
            "ema",
            selection.ema
        );

    const mfi =
        getScore(
            "entry",
            "mfi",
            selection.mfi
        );

    const candle =
        getScore(
            "entry",
            "candle",
            selection.candle
        );

    const session =
        getScore(
            "entry",
            "session",
            selection.session
        );

    const total =
        vwap +
        ema +
        mfi +
        candle +
        session;

    return {

        vwap: vwap,

        ema: ema,

        mfi: mfi,

        candle: candle,

        session: session,

        total: total,

        maximum: 20

    };
}


/* =========================================================
   6. OVERALL SCORE
   ========================================================= */

function calculateOverallScore(
    setupScore,
    entryScore
) {

    return setupScore + entryScore;

}


/* =========================================================
   7. GRADE
   ========================================================= */

function calculateGrade(score) {

    if (score >= 90) {

        return "A+";

    }

    if (score >= 80) {

        return "A";

    }

    if (score >= 70) {

        return "B";

    }

    if (score >= 60) {

        return "C";

    }

    return "F";

}


/* =========================================================
   8. SETUP QUALITY
   ========================================================= */

function getSetupQuality(score) {

    if (score >= 72) {

        return "A+ SETUP";

    }

    if (score >= 64) {

        return "A SETUP";

    }

    if (score >= 56) {

        return "B SETUP";

    }

    if (score >= 48) {

        return "C SETUP";

    }

    return "WEAK SETUP";

}


/* =========================================================
   9. MANDATORY FILTERS
   ========================================================= */

function evaluateMandatoryFilters(filters) {

    const failures = [];


    /*
       HTF LOCATION
    */

    if (!filters.htfLocation) {

        failures.push(
            "No meaningful HTF location"
        );

    }


    /*
       LIQUIDITY SWEEP
    */

    if (!filters.liquiditySweep) {

        failures.push(
            "Required liquidity sweep missing"
        );

    }


    /*
       DISPLACEMENT
    */

    if (!filters.displacement) {

        failures.push(
            "Displacement missing"
        );

    }


    /*
       BOS / CHOCH
    */

    if (!filters.structureShift) {

        failures.push(
            "BOS / CHOCH missing"
        );

    }


    /*
       MID-RANGE
    */

    if (filters.midRange) {

        failures.push(
            "Entry is in mid-range"
        );

    }


    return {

        passed:
            failures.length === 0,

        failures

    };

}


/* =========================================================
   10. FINAL DECISION
   ========================================================= */

function calculateDecision(
    setupScore,
    entryScore,
    overallScore,
    mandatoryResult
) {

    /*
     * =====================================================
     * TRADING OS — REVERSAL DECISION GATE v0.2.3
     *
     * Location quality and entry quality are independent.
     *
     * A high overall score cannot compensate for a weak
     * entry trigger.
     * =====================================================
     */


    /*
     * =====================================================
     * GATE 1 — MANDATORY CONDITIONS
     * =====================================================
     *
     * Any mandatory failure immediately blocks the trade.
     */

    if (!mandatoryResult.passed) {

        return {

            decision: "NO TRADE",

            reason: mandatoryResult.failures,

            gate: "MANDATORY FAILURE",

            setupReady: false,

            entryReady: false

        };

    }


    /*
     * =====================================================
     * GATE 2 — SETUP QUALITY
     * =====================================================
     *
     * We need a meaningful reversal location.
     *
     * Minimum:
     * 60 / 80
     */

    if (setupScore < 60) {

        return {

            decision: "NO TRADE",

            reason: [
                "Setup quality below 60/80",
                "Reversal location is not strong enough"
            ],

            gate: "SETUP FAILURE",

            setupReady: false,

            entryReady: false

        };

    }


    /*
     * =====================================================
     * GATE 3 — ENTRY QUALITY
     * =====================================================
     *
     * Strong setup but weak trigger = WAIT.
     *
     * We do NOT enter simply because the overall score
     * happens to be high.
     */

    if (entryScore < 14) {

        return {

            decision: "WAIT",

            reason: [
                "Strong reversal location confirmed",
                "Entry confirmation is insufficient",
                "Wait for stronger VWAP / EMA / MFI / candle confirmation"
            ],

            gate: "ENTRY WAIT",

            setupReady: true,

            entryReady: false

        };

    }


    /*
     * =====================================================
     * GATE 4 — OVERALL CONFLUENCE
     * =====================================================
     *
     * Both location and trigger are good, but total
     * confluence must still meet the minimum threshold.
     */

    if (overallScore < 80) {

        return {

            decision: "WAIT",

            reason: [
                "Setup and entry conditions are present",
                "Overall confluence is below 80/100"
            ],

            gate: "CONFLUENCE WAIT",

            setupReady: true,

            entryReady: true

        };

    }


    /*
     * =====================================================
     * ALL GATES PASSED
     * =====================================================
     */

    return {

        decision: "TRADE",

        reason: [
            "Strong HTF reversal location",
            "Mandatory conditions passed",
            "Entry confirmation passed",
            "Overall confluence ≥ 80"
        ],

        gate: "ALL GATES PASSED",

        setupReady: true,

        entryReady: true

    };

}


/* =========================================================
   11. COMPLETE EVALUATION
   ========================================================= */

function evaluateReversalSetup(
    selections,
    filters
) {

    const setup =
        calculateSetupScore(
            selections
        );


    const entry =
        calculateEntryScore(
            selections
        );


    const overall =
        calculateOverallScore(
            setup.total,
            entry.total
        );


    const grade =
        calculateGrade(
            overall
        );


    const quality =
        getSetupQuality(
            setup.total
        );


    const mandatoryResult =
        evaluateMandatoryFilters(
            filters
        );


    const decision =
        calculateDecision(
            setup.total,
            entry.total,
            overall,
            mandatoryResult
        );


    return {

        setup,

        entry,

        overall,

        grade,

        quality,

        mandatory: mandatoryResult,

        decision

    };

}



/* =========================================================
   SIDEWAYS MARKET ENGINE v1.0.0
   - Range regime
   - Range location
   - Liquidity sweep
   - CVD + MFI confirmation
   - Breakout invalidation
   - 100 point score
   ========================================================= */

const SIDEWAYS_SCORE = {

    marketStructure: {
        "Clean Range": 5,
        "Developing Range": 3,
        "Choppy": 1,
        "Trending": 0
    },

    ema50: {
        "Flat": 4,
        "Slight Slope": 2,
        "Trending": 0
    },

    ema8: {
        "Flat": 3,
        "Mild Whipsaw": 2,
        "Strong Trend": 0
    },

    vwapState: {
        "Flat": 3,
        "Slight Slope": 2,
        "Directional": 0
    },

    rangeBoundaries: {
        "Very Clear": 3,
        "Clear": 2,
        "Weak": 1,
        "Unclear": 0
    },

    rangeDuration: {
        "Established": 2,
        "Developing": 1,
        "New": 0
    },

    distanceMidpoint: {
        "Far": 4,
        "Moderate": 2,
        "Near": 0
    },

    targetSpace: {
        "Excellent": 5,
        "Good": 3,
        "Limited": 1,
        "Poor": 0
    },

    oppositeBoundary: {
        "Clear": 3,
        "Partially Clear": 1,
        "Unclear": 0
    },

    liquidityPool: {
        "Clear": 4,
        "Moderate": 2,
        "Weak": 1,
        "None": 0
    },

    liquiditySweep: {
        "Clean": 8,
        "Minor": 4,
        "None": 0
    },

    sweepDepth: {
        "Ideal": 3,
        "Moderate": 2,
        "Excessive": 0
    },

    returnInside: {
        "Strong": 3,
        "Weak": 1,
        "Failed": 0
    },

    rejection: {
        "Strong": 2,
        "Moderate": 1,
        "Weak": 0,
        "None": 0
    },

    candle: {
        "Engulfing": 4,
        "Strong Rejection": 3,
        "Pin Bar": 2,
        "Weak": 0
    },

    microStructure: {
        "BOS": 4,
        "CHOCH": 3,
        "Micro Shift": 2,
        "None": 0
    },

    emaConfirmation: {
        "Reclaimed": 2,
        "Directional Rejection": 2,
        "Neutral": 1,
        "Opposing": 0
    },

    vwapConfirmation: {
        "Confirming": 1,
        "Neutral": 1,
        "Opposing": 0
    },

    volume: {
        "Expansion": 1,
        "Normal": 1,
        "Weak": 0
    },

    momentum: {
        "Confirming": 1,
        "Neutral": 1,
        "Opposing": 0
    },

    stopPlacement: {
        "Excellent": 5,
        "Good": 4,
        "Acceptable": 2,
        "Poor": 0
    },

    rrQuality: {
        "≥3.0": 5,
        "2.5–2.99": 4,
        "2.0–2.49": 2,
        "<2.0": 0
    },

    riskTargetSpace: {
        "Excellent": 4,
        "Good": 3,
        "Limited": 1,
        "Poor": 0
    },

    breakoutRisk: {
        "Very Low": 3,
        "Low": 2,
        "Moderate": 1,
        "High": 0
    },

    newsRisk: {
        "None": 3,
        "Low": 2,
        "Moderate": 1,
        "High": 0
    }
};


function sideScore(field, value) {
    return SIDEWAYS_SCORE[field]?.[value] ?? 0;
}


function scoreSidewaysPriceLocation(direction, location) {

    const longMap = {
        "Range Low": 8,
        "Lower Third": 4,
        "Mid Range": 0,
        "Upper Third": 0,
        "Range High": -5
    };

    const shortMap = {
        "Range High": 8,
        "Upper Third": 4,
        "Mid Range": 0,
        "Lower Third": 0,
        "Range Low": -5
    };

    return direction === "SHORT"
        ? (shortMap[location] ?? 0)
        : (longMap[location] ?? 0);
}


function scoreCVD(direction, value) {

    const bullish = [
        "Strong Bullish Confirmation",
        "Strong Bullish Divergence",
        "Bullish Divergence",
        "Bullish Absorption"
    ];

    const bearish = [
        "Strong Bearish Confirmation",
        "Strong Bearish Divergence",
        "Bearish Divergence",
        "Bearish Absorption"
    ];

    if (value === "Neutral") return 2;

    if (direction === "LONG") {
        if (bullish.includes(value)) {
            return value.includes("Strong") ? 5 : 4;
        }
        if (bearish.includes(value)) return 0;
    }

    if (direction === "SHORT") {
        if (bearish.includes(value)) {
            return value.includes("Strong") ? 5 : 4;
        }
        if (bullish.includes(value)) return 0;
    }

    return 2;
}


function scoreMFI(direction, value) {

    const bullish = [
        "Strong Bullish Confirmation",
        "Bullish Divergence",
        "Oversold → Bullish Shift"
    ];

    const bearish = [
        "Strong Bearish Confirmation",
        "Bearish Divergence",
        "Overbought → Bearish Shift"
    ];

    if (value === "Neutral") return 1;

    if (direction === "LONG") {
        return bullish.includes(value) ? 2 : 0;
    }

    if (direction === "SHORT") {
        return bearish.includes(value) ? 2 : 0;
    }

    return 1;
}


function calculateSidewaysMarketScore(s) {

    return Math.min(20,
        sideScore("marketStructure", s.marketStructure) +
        sideScore("ema50", s.ema50) +
        sideScore("ema8", s.ema8) +
        sideScore("vwapState", s.vwapState) +
        sideScore("rangeBoundaries", s.rangeBoundaries) +
        sideScore("rangeDuration", s.rangeDuration)
    );
}


function calculateSidewaysLocationScore(s) {

    const location =
        scoreSidewaysPriceLocation(
            s.direction,
            s.priceLocation
        );

    return Math.max(0, Math.min(20,
        location +
        sideScore("distanceMidpoint", s.distanceMidpoint) +
        sideScore("targetSpace", s.targetSpace) +
        sideScore("oppositeBoundary", s.oppositeBoundary)
    ));
}


function calculateSidewaysLiquidityScore(s) {

    return Math.min(20,
        sideScore("liquidityPool", s.liquidityPool) +
        sideScore("liquiditySweep", s.liquiditySweep) +
        sideScore("sweepDepth", s.sweepDepth) +
        sideScore("returnInside", s.returnInside) +
        sideScore("rejection", s.rejection)
    );
}


function calculateSidewaysConfirmationScore(s) {

    return Math.min(20,
        sideScore("candle", s.candle) +
        sideScore("microStructure", s.microStructure) +
        scoreCVD(s.direction, s.cvd) +
        scoreMFI(s.direction, s.mfi) +
        sideScore("emaConfirmation", s.emaConfirmation) +
        sideScore("vwapConfirmation", s.vwapConfirmation) +
        sideScore("volume", s.volume) +
        sideScore("momentum", s.momentum)
    );
}


function calculateSidewaysRiskScore(s) {

    return Math.min(20,
        sideScore("stopPlacement", s.stopPlacement) +
        sideScore("rrQuality", s.rrQuality) +
        sideScore("riskTargetSpace", s.riskTargetSpace) +
        sideScore("breakoutRisk", s.breakoutRisk) +
        sideScore("newsRisk", s.newsRisk)
    );
}


function getSidewaysGrade(score) {

    if (score >= 90) return "A+";
    if (score >= 80) return "A";
    if (score >= 70) return "B";
    if (score >= 60) return "C";
    return "D";
}


function evaluateSidewaysHardFilters(s) {

    const failures = [];
    const waits = [];

    if (s.marketStructure === "Trending") {
        failures.push("Market is trending — sideways strategy disabled");
    }

    if (s.rangeBoundaries === "Unclear") {
        failures.push("Range boundaries are unclear");
    }

    if (s.priceLocation === "Mid Range") {
        failures.push("Entry is in the middle of the range");
    }

    if (s.breakoutStatus === "Expansion Breakout") {
        failures.push("Expansion breakout detected — range invalidated");
    }

    if (
        ["Strong Close", "Expansion Breakout"].includes(s.breakoutStatus) &&
        s.momentumExpansion === "Strong"
    ) {
        failures.push("Strong breakout + momentum expansion — range invalidated");
    }

    if (s.newsRisk === "High") {
        failures.push("High-impact news risk");
    }

    if (s.stopPlacement === "Poor") {
        failures.push("Stop placement is poor");
    }

    if (s.rrQuality === "<2.0") {
        failures.push("R:R is below the 2.0 minimum");
    }

    if (
        s.breakoutStatus === "Strong Close" &&
        s.momentumExpansion === "Strong"
    ) {
        failures.push(
            "Breakout momentum is expanding — range trade is invalid"
        );
    }

    if (s.retestStatus === "Failed Retest") {
        waits.push(
            "Range breakout retest has failed — do not force the range entry"
        );
    }

    if (s.liquiditySweep === "None") {
        waits.push("Wait for a liquidity sweep at the range extreme");
    }

    if (s.returnInside === "Failed") {
        waits.push("Price has not reclaimed the range");
    }

    if (s.microStructure === "None") {
        waits.push("Wait for a micro structure shift");
    }

    if (
        s.candle === "Weak" &&
        s.cvd === "Neutral"
    ) {
        waits.push("Entry candle and order-flow confirmation are weak");
    }

    return {
        passed: failures.length === 0,
        failures,
        waits,
        rangeInvalidated:
            failures.some(x =>
                x.includes("range invalidated") ||
                x.includes("trending")
            )
    };
}


function calculateSidewaysDecision(score, grade, hard) {

    if (!hard.passed) {
        return {
            decision: "NO TRADE",
            label: "NO TRADE",
            reason: hard.failures,
            gate: "HARD FILTER",
            setupReady: false,
            entryReady: false
        };
    }

    if (hard.waits.length > 0) {
        return {
            decision: "WAIT",
            label: "WAIT",
            reason: hard.waits,
            gate: "ENTRY WAIT",
            setupReady: true,
            entryReady: false
        };
    }

    if (score < 80) {
        return {
            decision: "WAIT",
            label: "WAIT",
            reason: [
                "Range conditions are present",
                "Overall trade quality is below the 80/100 execution threshold"
            ],
            gate: "QUALITY WAIT",
            setupReady: true,
            entryReady: false
        };
    }

    if (score >= 90) {
        return {
            decision: "TRADE",
            label: "A+ TRADE",
            reason: [
                "A+ sideways range setup",
                "Liquidity sweep and confirmation conditions passed"
            ],
            gate: "ALL GATES PASSED",
            setupReady: true,
            entryReady: true
        };
    }

    if (score >= 80) {
        return {
            decision: "TRADE",
            label: "A TRADE",
            reason: [
                "Strong sideways confluence",
                "Risk and range conditions passed"
            ],
            gate: "ALL GATES PASSED",
            setupReady: true,
            entryReady: true
        };
    }

    if (score >= 70) {
        return {
            decision: "SELECTIVE",
            label: "B SELECTIVE",
            reason: [
                "Tradeable range setup but not A-grade",
                "Use only if backtested for this pair/session"
            ],
            gate: "SELECTIVE",
            setupReady: true,
            entryReady: true
        };
    }

    if (score >= 60) {
        return {
            decision: "WAIT",
            label: "C WAIT",
            reason: [
                "Sideways conditions exist",
                "Confluence is below the minimum trade threshold"
            ],
            gate: "CONFLUENCE WAIT",
            setupReady: true,
            entryReady: false
        };
    }

    return {
        decision: "NO TRADE",
        label: "D NO TRADE",
        reason: [
            "Sideways setup quality is too weak"
        ],
        gate: "SCORE FAILURE",
        setupReady: false,
        entryReady: false
    };
}


function evaluateSidewaysSetup(selections, filters = {}) {

    const s = selections;

    const market = calculateSidewaysMarketScore(s);
    const location = calculateSidewaysLocationScore(s);
    const liquidity = calculateSidewaysLiquidityScore(s);
    const confirmation = calculateSidewaysConfirmationScore(s);
    const risk = calculateSidewaysRiskScore(s);

    const overall = Math.round(
        market + location + liquidity + confirmation + risk
    );

    const hard = evaluateSidewaysHardFilters(s);

    const grade = getSidewaysGrade(overall);

    const decision = calculateSidewaysDecision(
        overall,
        grade,
        hard
    );

    return {
        strategy: "SIDEWAYS",
        setup: {
            market,
            location,
            liquidity,
            total: market + location + liquidity,
            maximum: 60
        },
        entry: {
            confirmation,
            risk,
            total: confirmation + risk,
            maximum: 40
        },
        sections: {
            market,
            location,
            liquidity,
            confirmation,
            risk
        },
        overall,
        grade,
        quality:
            grade === "A+" ? "A+ RANGE" :
            grade === "A" ? "A RANGE" :
            grade === "B" ? "B RANGE" :
            grade === "C" ? "C RANGE" :
            "WEAK RANGE",
        mandatory: hard,
        decision
    };
}



/* =========================================================
   TREND FOLLOWING ENGINE v1.0.0
   =========================================================
   Score = confluence quality, not a statistically calibrated
   win probability. "Confidence" is a model-derived score.
   Historical calibration can be added after enough journal data.
   ========================================================= */

const TREND_SCORE = {
    marketRegime: {
        "Strong Trend": 5, "Established Trend": 4,
        "Developing Trend": 2, "Choppy": 0, "Sideways": 0
    },
    ema50: {
        "Strong Slope": 3, "Clear Slope": 2,
        "Flat / Developing": 1, "Opposing": 0
    },
    emaStack: {
        "Perfect Alignment": 4, "Strong Alignment": 3,
        "Partial Alignment": 2, "Mixed": 0, "Opposing": 0
    },
    adx: {
        "Very Strong": 3, "Strong": 2.5, "Moderate": 1.5,
        "Weak": 0.5, "Absent": 0
    },
    vwapRegime: {
        "Strongly Directional": 3, "Directional": 2,
        "Flat / Neutral": 1, "Opposing": 0
    },
    maturity: {
        "Healthy / Early": 2, "Established": 2,
        "Late": 1, "Exhausted": 0
    },

    htfTrend: {
        "Strongly Aligned": 6, "Aligned": 4,
        "Neutral": 2, "Opposing": 0
    },
    htfLocation: {
        "Clean Continuation Zone": 4, "Favourable Zone": 3,
        "Neutral": 2, "Major Resistance / Supply": 0,
        "Major Support / Demand": 0
    },
    liquidityContext: {
        "Liquidity Taken + Clear Path": 4, "Liquidity Taken": 3,
        "Internal Liquidity Only": 2, "Unclear": 1,
        "Against Direction": 0
    },
    impulse: {
        "Strong Displacement": 3, "Healthy Impulse": 2,
        "Moderate": 1, "Weak / Choppy": 0
    },
    structure: {
        "Clean HH/HL or LL/LH": 3, "Confirmed BOS Continuation": 3,
        "Developing Structure": 2, "Mixed": 1, "Broken": 0
    },

    pullback: {
        "Clean Controlled Pullback": 5, "Normal Pullback": 4,
        "Deep but Healthy": 3, "Messy / Choppy": 1,
        "Impulse Extension": 0
    },
    ema8Retest: {
        "Clean Retest + Hold": 4, "Retest + Rejection": 4,
        "Near EMA": 2, "No Retest": 1, "EMA Lost": 0
    },
    orderBlock: {
        "Fresh + Aligned": 4, "Valid + Aligned": 3,
        "Used Once": 2, "Weak": 1, "None": 0
    },
    valueLocation: {
        "Optimal Pullback Zone": 4, "Favourable": 3,
        "Neutral": 2, "Extended": 1, "Overextended": 0
    },
    extension: {
        "Healthy": 3, "Moderate": 2, "Extended": 1, "Extreme": 0
    },

    ema8Trigger: {
        "Break + Close + Hold": 5, "Break + Close": 4,
        "Reclaim / Rejection": 3, "Weak Break": 1, "Opposing": 0
    },
    candle: {
        "Engulfing + Displacement": 4, "Strong Displacement Candle": 3,
        "Engulfing": 2, "Rejection Candle": 1, "Weak / None": 0
    },
    microBOS: {
        "Clean BOS": 4, "Strong Micro Shift": 3,
        "Micro Shift": 2, "None": 0, "Opposing": 0
    },
    cvd: {
        "Strong Trend Confirmation": 4, "Trend Confirmation": 3,
        "Neutral": 1, "Divergence Against": 0,
        "Strong Delta Against": 0
    },
    mfi: {
        "Strong Momentum Confirmation": 2, "Momentum Confirmation": 1.5,
        "Neutral": 1, "Divergence": 0.5, "Opposing": 0
    },
    volume: {
        "Expansion on Trigger": 2, "Healthy": 1.5,
        "Normal": 1, "Weak": 0, "Climactic": 0.5
    },
    session: {
        "London/NY Overlap": 2, "London": 1.5,
        "New York": 1.5, "Asia": 0.75, "Low Liquidity": 0
    },
    macro: {
        "Strongly Aligned": 2, "Aligned": 1.5,
        "Neutral": 1, "Conflict": 0
    },

    stopPlacement: {
        "Excellent — Structural": 3, "Good — Structural": 2.5,
        "Acceptable": 1.5, "Tight / Vulnerable": 0.5, "Poor": 0
    },
    rrQuality: {
        "≥3.0": 3, "2.5–2.99": 2.5,
        "2.0–2.49": 2, "1.5–1.99": 1, "<1.5": 0
    },
    targetSpace: {
        "Excellent": 3, "Good": 2.5, "Moderate": 1.5,
        "Limited": 0.5, "Poor": 0
    },
    atr: {
        "Healthy": 2, "Normal": 1.5,
        "High": 0.75, "Extreme": 0
    },
    news: {
        "None": 2, "Low": 1.5, "Moderate": 0.75, "High": 0
    },
    entryExtension: {
        "Not Extended": 2, "Moderate": 1.5,
        "Late": 0.5, "Chasing": 0
    }
};

function trendScore(field, value) {
    return TREND_SCORE[field]?.[value] ?? 0;
}

function calculateTrendRegimeScore(s) {
    return trendScore("marketRegime", s.marketRegime) +
        trendScore("ema50", s.ema50) +
        trendScore("emaStack", s.emaStack) +
        trendScore("adx", s.adx) +
        trendScore("vwapRegime", s.vwapRegime) +
        trendScore("maturity", s.maturity);
}

function calculateTrendHTFScore(s) {
    return trendScore("htfTrend", s.htfTrend) +
        trendScore("htfLocation", s.htfLocation) +
        trendScore("liquidityContext", s.liquidityContext) +
        trendScore("impulse", s.impulse) +
        trendScore("structure", s.structure);
}

function calculateTrendPullbackScore(s) {
    return trendScore("pullback", s.pullback) +
        trendScore("ema8Retest", s.ema8Retest) +
        trendScore("orderBlock", s.orderBlock) +
        trendScore("valueLocation", s.valueLocation) +
        trendScore("extension", s.extension);
}

function calculateTrendEntryScore(s) {
    return trendScore("ema8Trigger", s.ema8Trigger) +
        trendScore("candle", s.candle) +
        trendScore("microBOS", s.microBOS) +
        trendScore("cvd", s.cvd) +
        trendScore("mfi", s.mfi) +
        trendScore("volume", s.volume) +
        trendScore("session", s.session) +
        trendScore("macro", s.macro);
}

function calculateTrendRiskScore(s) {
    return trendScore("stopPlacement", s.stopPlacement) +
        trendScore("rrQuality", s.rrQuality) +
        trendScore("targetSpace", s.targetSpace) +
        trendScore("atr", s.atr) +
        trendScore("news", s.news) +
        trendScore("entryExtension", s.entryExtension);
}

function getTrendGrade(score) {
    if (score >= 90) return "A+";
    if (score >= 80) return "A";
    if (score >= 70) return "B";
    if (score >= 60) return "C";
    return "F";
}

function getTrendConfidence(score) {
    if (score >= 90) return { band: "VERY HIGH", range: "90–100%" };
    if (score >= 80) return { band: "HIGH", range: "80–89%" };
    if (score >= 70) return { band: "MODERATE-HIGH", range: "70–79%" };
    if (score >= 60) return { band: "SELECTIVE", range: "60–69%" };
    return { band: "LOW", range: "<60%" };
}

function evaluateTrendHardFilters(s) {
    const failures = [];

    if (["Sideways", "Choppy"].includes(s.marketRegime))
        failures.push("Market is not trending");

    if (s.htfTrend === "Opposing")
        failures.push("HTF trend is opposing");

    if (s.structure === "Broken")
        failures.push("Trend structure is broken");

    if (s.pullback === "Impulse Extension")
        failures.push("No pullback — price is extended");

    if (s.ema8Retest === "EMA Lost")
        failures.push("8 EMA lost");

    if (s.ema8Trigger === "Opposing")
        failures.push("Entry trigger is opposing");

    if (s.cvd === "Strong Delta Against")
        failures.push("CVD strongly opposes trade");

    if (s.news === "High")
        failures.push("High-impact news risk");

    if (s.atr === "Extreme")
        failures.push("Extreme volatility");

    if (s.rrQuality === "<1.5")
        failures.push("R:R below minimum");

    if (s.targetSpace === "Poor")
        failures.push("Insufficient target space");

    if (s.entryExtension === "Chasing")
        failures.push("Entry is chasing price");

    return { passed: failures.length === 0, failures };
}

function calculateTrendDecision(score, grade, hard, sections) {
    if (!hard.passed) {
        return {
            decision: "NO TRADE",
            reason: hard.failures,
            gate: "MANDATORY FAILURE",
            setupReady: false,
            entryReady: false
        };
    }

    if (sections.regime < 13) {
        return {
            decision: "NO TRADE",
            reason: ["Trend regime is too weak", "Wait for cleaner directional structure"],
            gate: "REGIME FAILURE",
            setupReady: false,
            entryReady: false
        };
    }

    if (sections.htf < 13) {
        return {
            decision: "WAIT",
            reason: ["Trend exists but HTF/structure quality is insufficient"],
            gate: "HTF WAIT",
            setupReady: true,
            entryReady: false
        };
    }

    if (sections.pullback < 12) {
        return {
            decision: "WAIT",
            reason: ["Trend is valid", "Wait for a cleaner pullback / 8 EMA retest / value location"],
            gate: "PULLBACK WAIT",
            setupReady: true,
            entryReady: false
        };
    }

    if (sections.entry < 16) {
        return {
            decision: "WAIT",
            reason: ["Trend location is valid", "Entry confirmation is not strong enough"],
            gate: "ENTRY WAIT",
            setupReady: true,
            entryReady: false
        };
    }

    if (sections.risk < 9) {
        return {
            decision: "WAIT",
            reason: ["Technical setup is present", "Risk/target quality is insufficient"],
            gate: "RISK WAIT",
            setupReady: true,
            entryReady: true
        };
    }

    if (score < 80) {
        return {
            decision: "WAIT",
            reason: ["Trend setup is developing", "Overall confluence is below 80/100"],
            gate: "CONFLUENCE WAIT",
            setupReady: true,
            entryReady: true
        };
    }

    if (score >= 90) {
        return {
            decision: "TRADE",
            reason: ["A+ trend continuation", "Regime, pullback, trigger and risk gates passed"],
            gate: "ALL GATES PASSED",
            setupReady: true,
            entryReady: true
        };
    }

    return {
        decision: "TRADE",
        reason: ["A-grade trend continuation", "All mandatory trend filters passed"],
        gate: "ALL GATES PASSED",
        setupReady: true,
        entryReady: true
    };
}

function evaluateTrendSetup(selections, filters = {}) {
    const s = selections;

    const sections = {
        regime: calculateTrendRegimeScore(s),
        htf: calculateTrendHTFScore(s),
        pullback: calculateTrendPullbackScore(s),
        entry: calculateTrendEntryScore(s),
        risk: calculateTrendRiskScore(s)
    };

    const overall = Math.round(
        Math.min(
            100,
            sections.regime +
            sections.htf +
            sections.pullback +
            sections.entry +
            sections.risk
        ) * 100
    ) / 100;

    const grade = getTrendGrade(overall);
    const confidence = getTrendConfidence(overall);
    const hard = evaluateTrendHardFilters(s);
    const decision = calculateTrendDecision(overall, grade, hard, sections);

    return {
        strategy: "TREND",
        strategyMode: "TREND",
        selections: s,
        sections,
        setup: { total: sections.regime + sections.htf + sections.pullback, maximum: 60 },
        entry: { total: sections.entry + sections.risk, maximum: 40 },
        overall,
        grade,
        confidence,
        decision,
        mandatory: hard
    };
}


/* =========================================================
   VOLATILITY ENGINE v1.0.0
   Two-layer model:
   1) Validate volatility regime
   2) Validate tradeable expansion/sweep/continuation setup
   ========================================================= */

const VOLATILITY_SCORE = {
    /*
     * Layer 1 is deliberately capped at 20 points.
     * Volatility Phase is now a REAL scoring input, not just a display/gate.
     * This keeps the section at /20 while rewarding the preferred execution
     * window (Retest) and avoiding double-counting the same volatility signal.
     */
    volState: { "High Volatility": 4, "Expanding": 3, "Normal": 1, "Extreme": 0 },
    volatilityPhase: {
        "1. Compression": 0,
        "2. Expansion": 2,
        "3. Confirmation": 3,
        "4. Retest": 5,
        "5. Continuation": 1,
        "6. Exhaustion": 0
    },
    atrPercentile: { ">85th Percentile": 4, "70–85th Percentile": 3, "50–70th Percentile": 2, "<50th Percentile": 0 },
    atrExpansion: { "Strong Expansion": 3, "Clear Expansion": 2, "Increasing": 2, "Flat / Contracting": 0 },
    candleRange: { "Strong Expansion": 2, "Clear Expansion": 2, "Mild Expansion": 1, "No Expansion": 0 },
    volumeExpansion: { "Significant Expansion": 2, "Above Average": 2, "Average": 1, "Below Average": 0 },

    htfDirection: { "Strongly Aligned": 5, "Aligned": 4, "Neutral": 2, "Opposing": 0 },
    liquidityLocation: { "Major HTF Liquidity Target": 5, "Clear Liquidity Pool": 4, "Nearby Liquidity": 2, "No Meaningful Liquidity": 0 },
    liquidityEvent: { "Major Sweep + Rejection": 5, "Clear Sweep": 4, "Minor Sweep": 2, "None": 0 },
    structure: { "BOS + Displacement": 5, "Confirmed BOS": 4, "Developing Shift": 2, "Mixed": 1, "Broken / Unclear": 0 },

    breakoutQuality: { "Strong Close + Displacement": 5, "Strong Close": 4, "Weak Close": 2, "Wick Only": 1, "No Break": 0 },
    displacement: { "Exceptional": 5, "Strong": 4, "Clear": 3, "Weak": 1, "None": 0 },
    emaStack: { "3/5/8 + 50 Fully Aligned": 4, "3/5/8 Aligned + 50 Support": 3, "Partial Alignment": 2, "Mixed": 1, "Opposing": 0 },
    vwapAcceptance: { "Strong Acceptance": 3, "Acceptance": 2, "Neutral": 1, "Rejection / Opposing": 0 },
    retest: { "Clean Retest + Hold": 3, "Retest + Rejection": 3, "Shallow Retest": 2, "Deep / Unclear": 1, "No Retest / Chasing": 0 },

    setupType: { "Expansion Breakout": 5, "Liquidity Sweep Reversal": 5, "Expansion Continuation": 5, "Unclear / Mixed": 0 },
    cvd: { "Strong Directional Confirmation": 5, "Directional Confirmation": 4, "Neutral": 2, "Divergence Against": 0, "Strong Delta Against": 0 },
    triggerCandle: { "Engulfing + Displacement": 5, "Strong Displacement": 4, "Engulfing / Rejection": 3, "Weak": 1, "None": 0 },
    microBOS: { "Clean BOS / Shift": 5, "Strong Micro Shift": 4, "Micro Shift": 2, "None": 0, "Opposing": 0 },
    participation: { "Strong Participation": 5, "Healthy Participation": 4, "Normal": 2, "Weak": 1, "Climactic / Exhausted": 0 },

    stopPlacement: { "Excellent — Beyond Structural Invalidation": 5, "Good — Structural": 4, "Acceptable": 2, "Tight / Vulnerable": 1, "Poor": 0 },
    rrQuality: { "≥3.0": 5, "2.5–2.99": 4, "2.0–2.49": 3, "1.5–1.99": 1, "<1.5": 0 },
    entryExtension: { "Ideal Retest": 5, "Slightly Late": 3, "Late": 1, "Chasing": 0 },
    spreadRisk: { "Normal": 0, "Slightly Elevated": 1, "Wide": 2, "Abnormal": 5 },
    newsRisk: { "None": 0, "Elevated": 1, "Major Event Nearby": 2, "Active Event Spike": 5 }
};

function volatilityScore(field, value) { return VOLATILITY_SCORE[field]?.[value] ?? 0; }
function calculateVolatilityRegimeScore(s) {
    return volatilityScore("volState", s.volState) +
        volatilityScore("volatilityPhase", s.volatilityPhase) +
        volatilityScore("atrPercentile", s.atrPercentile) +
        volatilityScore("atrExpansion", s.atrExpansion) +
        volatilityScore("candleRange", s.candleRange) +
        volatilityScore("volumeExpansion", s.volumeExpansion);
}
function calculateVolatilityHTFScore(s) {
    return volatilityScore("htfDirection", s.htfDirection) + volatilityScore("liquidityLocation", s.liquidityLocation) + volatilityScore("liquidityEvent", s.liquidityEvent) + volatilityScore("structure", s.structure);
}
function calculateVolatilityExpansionScore(s) {
    return volatilityScore("breakoutQuality", s.breakoutQuality) + volatilityScore("displacement", s.displacement) + volatilityScore("emaStack", s.emaStack) + volatilityScore("vwapAcceptance", s.vwapAcceptance) + volatilityScore("retest", s.retest);
}
function calculateVolatilityEntryScore(s) {
    return volatilityScore("setupType", s.setupType) + volatilityScore("cvd", s.cvd) + volatilityScore("triggerCandle", s.triggerCandle) + volatilityScore("microBOS", s.microBOS) + volatilityScore("participation", s.participation);
}
function calculateVolatilityRiskScore(s) {
    return volatilityScore("stopPlacement", s.stopPlacement) + volatilityScore("rrQuality", s.rrQuality) + volatilityScore("entryExtension", s.entryExtension);
}
function getVolatilityGrade(score) {
    if (score >= 90) return "A+";
    if (score >= 80) return "A";
    if (score >= 70) return "B";
    if (score >= 60) return "C";
    return "F";
}
function getVolatilityConfidence(score) {
    if (score >= 90) return { band: "VERY HIGH", range: "90–100%" };
    if (score >= 80) return { band: "HIGH", range: "80–89%" };
    if (score >= 70) return { band: "MODERATE-HIGH", range: "70–79%" };
    if (score >= 60) return { band: "SELECTIVE", range: "60–69%" };
    return { band: "LOW", range: "<60%" };
}
function getVolatilityPhase(s) {
    const phase = s.volatilityPhase || "1. Compression";
    return phase;
}

function evaluateVolatilityPhase(s) {
    const phase = getVolatilityPhase(s);
    if (phase === "1. Compression") return { status: "WAIT", gate: "PHASE WAIT", reason: ["Volatility is still in compression", "Wait for expansion before considering an entry"] };
    if (phase === "2. Expansion") return { status: "WAIT", gate: "PHASE WAIT", reason: ["Expansion is developing", "Wait for confirmation instead of chasing the initial impulse"] };
    if (phase === "3. Confirmation") return { status: "WAIT", gate: "PHASE CONFIRMATION", reason: ["Expansion is confirmed", "Wait for the retest and entry trigger"] };
    if (phase === "4. Retest") return { status: "ENTRY WINDOW", gate: "PHASE RETEST", reason: ["Price is in the preferred retest phase", "Execute only if the remaining entry and risk gates pass"] };
    if (phase === "5. Continuation") return { status: "WAIT", gate: "PHASE CONTINUATION", reason: ["Volatility has moved into continuation", "Do not open a fresh position here; wait for a new pullback/retest cycle"] };
    if (phase === "6. Exhaustion") return { status: "BLOCKED", gate: "PHASE EXHAUSTION", reason: ["Volatility is showing exhaustion", "Do not initiate a new trade; wait for a new cycle"] };
    return { status: "WAIT", gate: "PHASE WAIT", reason: ["Volatility phase is not defined"] };
}

function classifyVolatilitySetup(s) {
    if (s.volState === "Extreme") return "V4 — EXTREME VOLATILITY";
    if (s.setupType === "Expansion Breakout") return "V1 — EXPANSION BREAKOUT";
    if (s.setupType === "Liquidity Sweep Reversal") return "V2 — LIQUIDITY SWEEP REVERSAL";
    if (s.setupType === "Expansion Continuation") return "V3 — EXPANSION CONTINUATION";
    return "V4 — UNCLEAR / MIXED";
}
function evaluateVolatilityHardFilters(s) {
    const failures = [];
    const waits = [];
    const phase = evaluateVolatilityPhase(s);
    if (phase.status === "BLOCKED") failures.push(...phase.reason);
    if (phase.status === "WAIT") waits.push(...phase.reason);
    if (s.volState === "Normal") failures.push("Layer 1 failed: volatility is not expanding enough");
    if (s.volState === "Extreme") failures.push("Extreme volatility — risk-control state, not a trade setup");
    if (s.structure === "Broken / Unclear") failures.push("Market structure is broken / unclear");
    if (s.htfDirection === "Opposing") failures.push("HTF direction opposes the setup");
    if (s.cvd === "Strong Delta Against") failures.push("CVD strongly opposes the trade");
    if (s.rrQuality === "<1.5") failures.push("R:R below 1.5 minimum");
    if (s.stopPlacement === "Poor") failures.push("Stop placement is structurally poor");
    if (s.entryExtension === "Chasing") failures.push("Entry is chasing the expansion");
    if (s.spreadRisk === "Abnormal") failures.push("Abnormal spread / execution conditions");
    if (s.newsRisk === "Active Event Spike") failures.push("Active event spike — wait for post-event structure");
    if (s.setupType === "Unclear / Mixed") waits.push("Setup type is unclear — classify the volatility event first");
    if (s.breakoutQuality === "Wick Only") waits.push("Breakout has not been accepted — wait for a strong close");
    if (s.retest === "No Retest / Chasing") waits.push("Wait for a controlled retest instead of chasing expansion");
    if (s.liquidityEvent === "None") waits.push("No meaningful liquidity event — confirm the expansion path");
    if (s.cvd === "Neutral") waits.push("CVD is neutral — wait for directional participation");
    return { passed: failures.length === 0, failures, waits, setupType: classifyVolatilitySetup(s) };
}
function calculateVolatilityDecision(score, grade, hard, sections, s) {
    if (!hard.passed) return { decision: "NO TRADE", reason: hard.failures, gate: "HARD FILTER", setupReady: false, entryReady: false };
    const phase = evaluateVolatilityPhase(s);
    if (phase.status === "BLOCKED") return { decision: "NO TRADE", reason: phase.reason, gate: phase.gate, setupReady: false, entryReady: false };
    if (phase.status === "WAIT") return { decision: "WAIT", reason: phase.reason, gate: phase.gate, setupReady: false, entryReady: false };
    if (sections.regime < 14) return { decision: "WAIT", reason: ["Layer 1 volatility regime is not strong enough", "Wait for measurable expansion"], gate: "REGIME WAIT", setupReady: false, entryReady: false };
    if (sections.htf < 12) return { decision: "WAIT", reason: ["Volatility exists", "HTF location / liquidity quality is insufficient"], gate: "HTF WAIT", setupReady: true, entryReady: false };
    if (sections.expansion < 12) return { decision: "WAIT", reason: ["Volatility is present", "Expansion/displacement has not reached execution quality"], gate: "EXPANSION WAIT", setupReady: true, entryReady: false };
    if (sections.entry < 16) return { decision: "WAIT", reason: ["Expansion is valid", "Order-flow / entry confirmation is not strong enough"], gate: "ENTRY WAIT", setupReady: true, entryReady: false };
    if (sections.risk < 9) return { decision: "WAIT", reason: ["Technical setup is present", "Risk / execution quality is insufficient"], gate: "RISK WAIT", setupReady: true, entryReady: true };
    if (hard.waits.length) return { decision: "WAIT", reason: hard.waits, gate: "CONFIRMATION WAIT", setupReady: true, entryReady: false };
    if (score < 80) return { decision: "WAIT", reason: ["Volatility setup is developing", "Overall confluence is below 80/100"], gate: "CONFLUENCE WAIT", setupReady: true, entryReady: false };
    if (score >= 90) return { decision: "TRADE", reason: ["A+ volatility setup", "Regime, structure, expansion, order flow and risk gates passed"], gate: "ALL GATES PASSED", setupReady: true, entryReady: true };
    return { decision: "TRADE", reason: ["A-grade volatility setup", "All mandatory volatility filters passed"], gate: "ALL GATES PASSED", setupReady: true, entryReady: true };
}
function evaluateVolatilitySetup(selections, filters = {}) {
    const s = selections;
    const sections = {
        regime: calculateVolatilityRegimeScore(s),
        htf: calculateVolatilityHTFScore(s),
        expansion: calculateVolatilityExpansionScore(s),
        entry: calculateVolatilityEntryScore(s),
        risk: calculateVolatilityRiskScore(s)
    };
    const overall = Math.round(Math.min(100, sections.regime + sections.htf + sections.expansion + sections.entry + sections.risk) * 100) / 100;
    const grade = getVolatilityGrade(overall);
    const confidence = getVolatilityConfidence(overall);
    const mandatory = evaluateVolatilityHardFilters(s);
    const decision = calculateVolatilityDecision(overall, grade, mandatory, sections, s);
    return {
        strategy: "VOLATILITY", strategyMode: "VOLATILITY", selections: s, sections,
        setup: { total: sections.regime + sections.htf + sections.expansion, maximum: 60 },
        entry: { total: sections.entry + sections.risk, maximum: 40 },
        overall, grade, confidence, decision, mandatory,
        setupType: mandatory.setupType,
        regimeState: s.volState,
        volatilityPhase: getVolatilityPhase(s),
        phaseState: evaluateVolatilityPhase(s)
    };
}

/* =========================================================
   UNIVERSAL STRATEGY DISPATCHER
   ========================================================= */

function evaluateSetup(selections, filters) {

    if (selections.strategyMode === "SIDEWAYS") {
        return evaluateSidewaysSetup(selections, filters);
    }

    if (selections.strategyMode === "TREND") {
        return evaluateTrendSetup(selections, filters);
    }

    if (selections.strategyMode === "VOLATILITY") {
        return evaluateVolatilitySetup(selections, filters);
    }

    return evaluateReversalSetup(selections, filters);
}

window.TradingOSTrendEngine = {
    evaluateTrendSetup,
    calculateTrendRegimeScore,
    calculateTrendHTFScore,
    calculateTrendPullbackScore,
    calculateTrendEntryScore,
    calculateTrendRiskScore,
    evaluateTrendHardFilters
};

window.TradingOSSidewaysEngine = {
    evaluateSidewaysSetup,
    calculateSidewaysMarketScore,
    calculateSidewaysLocationScore,
    calculateSidewaysLiquidityScore,
    calculateSidewaysConfirmationScore,
    calculateSidewaysRiskScore
};

window.TradingOSVolatilityEngine = {
    evaluateVolatilitySetup,
    calculateVolatilityRegimeScore,
    calculateVolatilityHTFScore,
    calculateVolatilityExpansionScore,
    calculateVolatilityEntryScore,
    calculateVolatilityRiskScore,
    evaluateVolatilityHardFilters,
    classifyVolatilitySetup,
    getVolatilityPhase,
    evaluateVolatilityPhase
};


/* =========================================================
   12. TEST FUNCTION
   ========================================================= */

function testScoringEngine() {

    const selections = {

        htfLocation:
            "Weekly Supply/Demand",

        liquidity:
            "PDH/PDL Sweep",

        marketStructure:
            "Displacement + CHOCH",

        orderFlow:
            "CVD Divergence + Absorption",

        vwap:
            "VWAP Reclaim",

        ema:
            "3/5/8 Alignment",

        mfi:
            "MFI Divergence",

        candle:
            "Engulfing + Displacement",

        session:
            "London/NY Overlap"

    };


    const filters = {

        htfLocation: true,

        liquiditySweep: true,

        displacement: true,

        structureShift: true,

        midRange: false

    };


    const result =
        evaluateSetup(
            selections,
            filters
        );


    console.log(
        "================================="
    );

    console.log(
        "TRADING OS SCORING ENGINE TEST"
    );

    console.log(
        "================================="
    );

    console.log(
        "Setup:",
        result.setup.total,
        "/ 80"
    );

    console.log(
        "Entry:",
        result.entry.total,
        "/ 20"
    );

    console.log(
        "Overall:",
        result.overall,
        "/ 100"
    );

    console.log(
        "Grade:",
        result.grade
    );

    console.log(
        "Decision:",
        result.decision.decision
    );

    console.log(
        "Mandatory:",
        result.mandatory.passed
    );

    console.log(
        "Full result:",
        result
    );

}


/* =========================================================
   END
   ========================================================= */