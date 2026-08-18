/* =========================================================
   TRADING OS — STRATEGY SELECTOR ENGINE v1.0.0
   Top → bottom market diagnosis.

   Strategy Selector answers:
   "What strategy fits the market?"

   It intentionally does NOT read the four strategy checklists.
   Those remain independent setup/entry validation engines.
   ========================================================= */

(function () {
    "use strict";

    const MODES = ["TREND", "REVERSAL", "SIDEWAYS", "VOLATILITY"];
    const NAMES = {
        TREND: "Trending",
        REVERSAL: "Reversal",
        SIDEWAYS: "Sideways",
        VOLATILITY: "Volatile"
    };

    const WEIGHTS = {
        htfLocation: 8,
        htfRangePosition: 6,
        marketStructure: 9,
        structuralEvent: 9,
        trendStrength: 8,
        vwapPosition: 6,
        vwapBehaviour: 6,
        cvdState: 5,
        priceCvd: 8,
        atrState: 7,
        volatilityBehaviour: 8,
        liquidityEvent: 9,
        displacement: 5,
        choch: 6
    };

    // Each entry is [Trend, Reversal, Sideways, Volatility] in points.
    // The weights above are the maximum contribution of each diagnostic.
    const MAP = {
        htfLocation: {
            "Strong trend continuation area": [8, 0, 0, 2],
            "HTF demand": [2, 8, 1, 2],
            "HTF supply": [2, 8, 1, 2],
            "Previous Day High": [0, 8, 1, 5],
            "Previous Day Low": [0, 8, 1, 5],
            "Previous Week High": [0, 8, 1, 5],
            "Previous Week Low": [0, 8, 1, 5],
            "Equal Highs": [0, 7, 2, 5],
            "Equal Lows": [0, 7, 2, 5],
            "HTF breakout area": [6, 3, 0, 8],
            "Inside HTF range": [1, 1, 7, 0],
            "Middle of HTF range": [0, 0, 8, 0],
            "Unknown": [0, 0, 0, 0]
        },
        htfRangePosition: {
            "At upper boundary": [1, 6, 5, 3],
            "Near upper boundary": [1, 4, 4, 2],
            "Middle": [0, 0, 6, 0],
            "Near lower boundary": [1, 4, 4, 2],
            "At lower boundary": [1, 6, 5, 3],
            "Outside range / breakout": [5, 2, 0, 6]
        },
        marketStructure: {
            "Strong HH/HL": [9, 0, 0, 2],
            "Weak HH/HL": [5, 1, 1, 1],
            "Strong LH/LL": [9, 0, 0, 2],
            "Weak LH/LL": [5, 1, 1, 1],
            "Range-bound": [0, 1, 9, 0],
            "Compression": [0, 1, 7, 6],
            "Transitional / mixed": [1, 7, 2, 5],
            "Unclear": [0, 0, 2, 0]
        },
        structuralEvent: {
            "Clean continuation BOS": [9, 0, 0, 3],
            "Failed BOS": [0, 7, 2, 3],
            "CHOCH": [0, 8, 1, 4],
            "Multiple CHOCH": [0, 9, 3, 5],
            "No structural event": [1, 0, 2, 0],
            "Structure unclear": [0, 0, 1, 0]
        },
        trendStrength: {
            "Very strong": [8, 0, 0, 3],
            "Strong": [7, 0, 0, 2],
            "Moderate": [5, 1, 1, 2],
            "Weak": [2, 2, 3, 2],
            "No trend": [0, 0, 8, 0],
            "Transitional": [1, 7, 2, 5]
        },
        vwapPosition: {
            "Strongly above": [6, 0, 0, 2],
            "Above": [5, 0, 1, 1],
            "Around VWAP": [0, 1, 6, 0],
            "Below": [5, 0, 1, 1],
            "Strongly below": [6, 0, 0, 2],
            "Repeatedly crossing": [0, 1, 6, 0]
        },
        vwapBehaviour: {
            "Holding above": [6, 0, 0, 1],
            "Holding below": [6, 0, 0, 1],
            "Clean reclaim": [2, 6, 1, 4],
            "Clean loss": [2, 6, 1, 4],
            "Rejection": [1, 5, 3, 3],
            "Repeated reclaim/loss": [0, 2, 7, 1],
            "No clear behaviour": [0, 0, 2, 0]
        },
        cvdState: {
            "Strong bullish": [4, 0, 0, 3],
            "Bullish": [3, 0, 0, 2],
            "Neutral": [0, 0, 4, 0],
            "Bearish": [3, 0, 0, 2],
            "Strong bearish": [4, 0, 0, 3],
            "Diverging": [0, 5, 1, 2],
            "Extreme expansion": [2, 2, 0, 5]
        },
        priceCvd: {
            "Bullish confirmation": [8, 0, 0, 3],
            "Bearish confirmation": [8, 0, 0, 3],
            "Bearish divergence": [0, 8, 1, 2],
            "Bullish divergence": [0, 8, 1, 2],
            "Neutral": [0, 0, 6, 0],
            "Expansion confirmation": [3, 2, 0, 8],
            "CVD leading price": [2, 3, 1, 5]
        },
        atrState: {
            "Extreme compression": [0, 1, 6, 7],
            "Low": [0, 0, 6, 4],
            "Normal": [4, 1, 1, 2],
            "Expanding": [6, 3, 0, 7],
            "High expansion": [4, 5, 0, 7],
            "Extreme / exhaustion": [0, 7, 1, 8]
        },
        volatilityBehaviour: {
            "Contracting": [0, 1, 5, 5],
            "Stable": [2, 0, 3, 1],
            "Gradually expanding": [5, 1, 0, 5],
            "Rapid expansion": [5, 3, 0, 8],
            "Spike": [2, 5, 0, 8],
            "Expansion after compression": [5, 3, 0, 8],
            "Expansion after liquidity sweep": [3, 6, 0, 8],
            "Exhaustion": [0, 8, 1, 6]
        },
        liquidityEvent: {
            "None": [2, 0, 2, 0],
            "Approaching liquidity": [1, 2, 3, 2],
            "Liquidity swept": [0, 6, 3, 4],
            "Sweep + rejection": [0, 8, 4, 4],
            "Sweep + displacement": [1, 9, 1, 7],
            "Sweep + CHOCH": [0, 10, 2, 6],
            "Multiple liquidity sweeps": [0, 8, 5, 6]
        },
        displacement: {
            "None": [0, 0, 2, 0],
            "Weak": [1, 1, 3, 2],
            "Moderate": [3, 2, 1, 3],
            "Strong": [5, 4, 0, 5],
            "Extreme": [3, 7, 0, 5]
        },
        choch: {
            "None": [1, 0, 2, 0],
            "Developing": [1, 4, 2, 3],
            "Confirmed": [0, 7, 2, 4],
            "Strong confirmed": [0, 10, 1, 5],
            "Failed CHOCH": [2, 5, 4, 2]
        }
    };

    const FIELD_META = [
        ["htfLocation", "HTF Location"],
        ["htfRangePosition", "HTF Range Position"],
        ["marketStructure", "Market Structure"],
        ["structuralEvent", "Structural Event"],
        ["trendStrength", "Trend Strength"],
        ["vwapPosition", "VWAP Position"],
        ["vwapBehaviour", "VWAP Behaviour"],
        ["cvdState", "CVD State"],
        ["priceCvd", "Price / CVD Relationship"],
        ["atrState", "ATR State"],
        ["volatilityBehaviour", "Volatility Behaviour"],
        ["liquidityEvent", "Liquidity Event"],
        ["displacement", "Displacement"],
        ["choch", "CHOCH"]
    ];

    const FIELD_IDS = {
        htfLocation: "selectorHTFLocation",
        htfRangePosition: "selectorHTFRangePosition",
        marketStructure: "selectorMarketStructure",
        structuralEvent: "selectorStructuralEvent",
        trendStrength: "selectorTrendStrength",
        vwapPosition: "selectorVWAPPosition",
        vwapBehaviour: "selectorVWAPBehaviour",
        cvdState: "selectorCVDState",
        priceCvd: "selectorPriceCVD",
        atrState: "selectorATRState",
        volatilityBehaviour: "selectorVolatilityBehaviour",
        liquidityEvent: "selectorLiquidityEvent",
        displacement: "selectorDisplacement",
        choch: "selectorCHOCH"
    };

    const STORAGE_KEY = "tradingOS.strategySelector.v1";
    const CONFIRMED_KEY = "tradingOS.confirmedStrategy.v1";

    function getValues() {
        const values = {};
        FIELD_META.forEach(([key]) => {
            const el = document.getElementById(FIELD_IDS[key]);
            values[key] = el ? el.value : "";
        });
        return values;
    }

    function isComplete(values) {
        return FIELD_META.every(([key]) => Boolean(values[key]));
    }

    function contribution(mode, key, value) {
        const index = MODES.indexOf(mode);
        const row = MAP[key]?.[value];
        return row ? Number(row[index] || 0) : 0;
    }

    function interactionBonuses(values) {
        const b = { TREND: 0, REVERSAL: 0, SIDEWAYS: 0, VOLATILITY: 0 };
        const reasons = [];

        const has = (key, val) => values[key] === val;
        const any = (key, vals) => vals.includes(values[key]);

        if (any("liquidityEvent", ["Sweep + CHOCH", "Sweep + displacement"]) && any("displacement", ["Strong", "Extreme"])) {
            b.REVERSAL += 7;
            b.VOLATILITY += 6;
            reasons.push("Liquidity event + strong displacement supports transition / volatility.");
        }
        if (has("liquidityEvent", "Sweep + CHOCH") && any("choch", ["Confirmed", "Strong confirmed"])) {
            b.REVERSAL += 10;
            reasons.push("Liquidity sweep + confirmed CHOCH is strong reversal evidence.");
        }
        if (any("liquidityEvent", ["Liquidity swept", "Sweep + rejection", "Sweep + displacement", "Sweep + CHOCH"]) && any("priceCvd", ["Bearish divergence", "Bullish divergence"])) {
            b.REVERSAL += 8;
            reasons.push("Liquidity sweep + CVD divergence increases reversal probability.");
        }
        if (any("liquidityEvent", ["Sweep + rejection", "Sweep + CHOCH"]) && any("vwapBehaviour", ["Clean reclaim", "Clean loss", "Rejection"])) {
            b.REVERSAL += 7;
            reasons.push("Liquidity event + VWAP transition/rejection supports reversal.");
        }
        if (any("marketStructure", ["Strong HH/HL", "Strong LH/LL"]) && has("structuralEvent", "Clean continuation BOS")) {
            b.TREND += 8;
            reasons.push("Strong structure + continuation BOS supports trend continuation.");
        }
        if (any("marketStructure", ["Strong HH/HL", "Strong LH/LL"]) && any("vwapBehaviour", ["Holding above", "Holding below"])) {
            b.TREND += 5;
        }
        if (any("marketStructure", ["Strong HH/HL", "Strong LH/LL"]) && any("priceCvd", ["Bullish confirmation", "Bearish confirmation"])) {
            b.TREND += 5;
        }
        if (any("marketStructure", ["Strong HH/HL", "Strong LH/LL"]) && has("structuralEvent", "Clean continuation BOS") && any("vwapBehaviour", ["Holding above", "Holding below"]) && any("priceCvd", ["Bullish confirmation", "Bearish confirmation"])) {
            b.TREND += 12;
            reasons.push("Structure + BOS + VWAP + CVD create strong directional alignment.");
        }
        if (any("marketStructure", ["Range-bound", "Compression"]) && any("trendStrength", ["Weak", "No trend"]) && has("vwapPosition", "Repeatedly crossing")) {
            b.SIDEWAYS += 10;
            reasons.push("Range + weak trend + VWAP equilibrium supports sideways conditions.");
        }
        if (any("marketStructure", ["Range-bound", "Compression"]) && any("atrState", ["Extreme compression", "Low"])) {
            b.SIDEWAYS += 7;
        }
        if (any("marketStructure", ["Range-bound", "Compression"]) && has("cvdState", "Neutral")) {
            b.SIDEWAYS += 5;
        }
        if (has("htfLocation", "Middle of HTF range") && has("trendStrength", "No trend") && any("vwapBehaviour", ["Repeated reclaim/loss", "No clear behaviour"])) {
            b.SIDEWAYS += 12;
            reasons.push("Middle HTF range + no trend + VWAP equilibrium is a strong sideways signature.");
        }
        if (has("atrState", "Expanding") && any("priceCvd", ["Expansion confirmation", "Bullish confirmation", "Bearish confirmation"]) && any("displacement", ["Strong", "Extreme"])) {
            b.VOLATILITY += 8;
            reasons.push("ATR expansion + participation + displacement supports volatility.");
        }
        if (has("volatilityBehaviour", "Expansion after compression")) {
            b.VOLATILITY += 10;
            reasons.push("Compression → expansion is a high-value volatility signature.");
        }
        if (has("volatilityBehaviour", "Expansion after liquidity sweep") && any("displacement", ["Strong", "Extreme"])) {
            b.VOLATILITY += 10;
            b.REVERSAL += 6;
            reasons.push("Post-sweep expansion with displacement supports volatile transition conditions.");
        }
        if (has("marketStructure", "Compression") && has("atrState", "Expanding") && has("priceCvd", "Expansion confirmation") && any("displacement", ["Strong", "Extreme"])) {
            b.VOLATILITY += 12;
            reasons.push("Compression → liquidity/expansion → displacement is a strong volatility setup.");
        }
        return { bonuses: b, reasons };
    }

    function score(values) {
        const raw = { TREND: 0, REVERSAL: 0, SIDEWAYS: 0, VOLATILITY: 0 };
        FIELD_META.forEach(([key]) => {
            MODES.forEach(mode => { raw[mode] += contribution(mode, key, values[key]); });
        });
        const interaction = interactionBonuses(values);
        MODES.forEach(mode => { raw[mode] += interaction.bonuses[mode]; });

        // Contextual overrides are evidence, not a hidden recommendation.
        // Add their strength to the regime score so the displayed score,
        // ranking and recommendation always agree. A hard override must
        // never produce a contradictory label such as “Reversal Candidate”
        // while another regime visibly has the higher score.
        const overrideBonuses = { TREND: 0, REVERSAL: 0, SIDEWAYS: 0, VOLATILITY: 0 };
        const overrideReasons = [];
        if (hasOverride(values, "SIDEWAYS")) {
            overrideBonuses.SIDEWAYS += 20;
            overrideReasons.push("HTF range equilibrium + no trend + VWAP crossing + compressed ATR strongly favours sideways conditions.");
        }
        if (hasOverride(values, "REVERSAL")) {
            overrideBonuses.REVERSAL += 25;
            overrideReasons.push("Liquidity sweep + displacement + confirmed CHOCH materially increases reversal probability.");
        }
        if (hasOverride(values, "VOLATILITY")) {
            overrideBonuses.VOLATILITY += 20;
            overrideReasons.push("Expansion + participation + displacement after compression/liquidity event materially increases volatility probability.");
        }
        MODES.forEach(mode => { raw[mode] += overrideBonuses[mode]; });

        // Keep the four regimes comparable without allowing a few confluence
        // bonuses to turn every strong market into an automatic 100/100.
        // The denominator is each regime's theoretical base maximum plus a
        // controlled confluence allowance. This keeps 90+ genuinely strong.
        const baseMax = { TREND: 83, REVERSAL: 99, SIDEWAYS: 80, VOLATILITY: 82 };
        const scores = {};
        MODES.forEach(mode => {
            const normalized = (raw[mode] / (baseMax[mode] + 40)) * 100;
            scores[mode] = Math.max(0, Math.min(100, Math.round(normalized)));
        });

        const ranked = MODES.map(mode => ({ mode, score: scores[mode] })).sort((a, b) => b.score - a.score);
        const primary = ranked[0];
        const secondary = ranked[1];
        const complete = isComplete(values);
        const gap = primary.score - secondary.score;

        let state = "INCOMPLETE";
        let recommendation = "WAIT";
        let confidence = "LOW";

        if (complete) {
            if (primary.score < 70) {
                state = "NO CLEAR REGIME";
                recommendation = "WAIT";
                confidence = "LOW";
            } else if (gap <= 6) {
                state = "REGIME CONFLICT";
                recommendation = "WAIT";
                confidence = "LOW";
            } else if (gap <= 11) {
                state = "PRIMARY + SECONDARY";
                recommendation = primary.mode;
                confidence = primary.score >= 85 ? "HIGH" : "MODERATE";
            } else {
                state = primary.score >= 85 ? "CLEAR REGIME" : "VALID REGIME";
                recommendation = primary.mode;
                confidence = primary.score >= 85 ? "HIGH" : "MODERATE";
            }
        }

        // Contextual overrides now act as score evidence rather than
        // forcibly replacing the ranking. This keeps the recommendation
        // and the visible regime scores internally consistent.
        if (complete) {
            const topAfterOverrides = ranked[0];
            const secondAfterOverrides = ranked[1];
            const overrideActive = Object.values(overrideBonuses).some(v => v > 0);
            if (overrideActive) {
                const newGap = topAfterOverrides.score - secondAfterOverrides.score;
                if (topAfterOverrides.score < 70) {
                    state = "NO CLEAR REGIME";
                    recommendation = "WAIT";
                    confidence = "LOW";
                } else if (newGap <= 6) {
                    state = "REGIME CONFLICT";
                    recommendation = "WAIT";
                    confidence = "LOW";
                } else if (newGap <= 11) {
                    state = "PRIMARY + SECONDARY";
                    recommendation = topAfterOverrides.mode;
                    confidence = topAfterOverrides.score >= 85 ? "HIGH" : "MODERATE";
                } else {
                    state = topAfterOverrides.score >= 85 ? "CLEAR REGIME" : "VALID REGIME";
                    recommendation = topAfterOverrides.mode;
                    confidence = topAfterOverrides.score >= 85 ? "HIGH" : "MODERATE";
                }
            }
        }

        const reasonScores = FIELD_META.map(([key, label]) => {
            const top = contribution(primary.mode, key, values[key]);
            return { label, value: values[key], points: top };
        }).filter(x => x.points > 0).sort((a, b) => b.points - a.points).slice(0, 5);

        return { values, raw, scores, ranked, primary, secondary, gap, complete, state, recommendation, confidence, interactionReasons: [...interaction.reasons, ...overrideReasons], topReasons: reasonScores };
    }

    function hasOverride(values, mode) {
        if (mode === "SIDEWAYS") {
            return values.htfLocation === "Middle of HTF range" &&
                values.trendStrength === "No trend" &&
                values.vwapPosition === "Repeatedly crossing" &&
                ["Extreme compression", "Low"].includes(values.atrState);
        }
        if (mode === "REVERSAL") {
            return ["Sweep + CHOCH", "Sweep + displacement"].includes(values.liquidityEvent) &&
                ["Strong", "Extreme"].includes(values.displacement) &&
                ["Confirmed", "Strong confirmed"].includes(values.choch);
        }
        if (mode === "VOLATILITY") {
            return values.atrState === "Expanding" &&
                values.priceCvd === "Expansion confirmation" &&
                ["Strong", "Extreme"].includes(values.displacement) &&
                ["Expansion after compression", "Expansion after liquidity sweep"].includes(values.volatilityBehaviour);
        }
        return false;
    }

    function load() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
            Object.entries(saved).forEach(([key, value]) => {
                const id = FIELD_IDS[key];
                const el = id && document.getElementById(id);
                if (el && Array.from(el.options).some(o => o.value === value)) el.value = value;
            });
        } catch (_) {}
    }

    function save(values) {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(values)); } catch (_) {}
    }

    function getConfirmedStrategy() {
        return localStorage.getItem(CONFIRMED_KEY) || "";
    }

    function setConfirmedStrategy(mode) {
        if (!MODES.includes(mode)) return;
        try { localStorage.setItem(CONFIRMED_KEY, mode); } catch (_) {}
        window.dispatchEvent(new CustomEvent("tradingos:strategy-confirmed", { detail: { mode } }));
    }

    function render() {
        const values = getValues();
        save(values);
        const result = score(values);
        window.TradingOSStrategySelector.latest = result;
        window.TradingOSStrategySelector.confirmed = getConfirmedStrategy();
        window.dispatchEvent(new CustomEvent("tradingos:strategy-selector-updated", { detail: result }));
        return result;
    }

    window.TradingOSStrategySelector = {
        MODES, NAMES, FIELD_IDS, WEIGHTS, MAP,
        getValues, score, render, load, save,
        getConfirmedStrategy, setConfirmedStrategy,
        latest: null,
        confirmed: ""
    };
})();
