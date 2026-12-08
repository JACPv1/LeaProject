"""The aggregate gate CI relies on: pass rate per category must meet its threshold."""

from evals.run_evals import THRESHOLDS, run


def test_quality_gates():
    report = run()
    for category, rate in report["summary"].items():
        assert rate >= THRESHOLDS[category], f"{category}: {rate:.0%} < {THRESHOLDS[category]:.0%}"
