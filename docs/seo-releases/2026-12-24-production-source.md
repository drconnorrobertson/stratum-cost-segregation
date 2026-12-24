# December 24 production-source follow-through

The standalone Form 3115 HTML was stale, while str-owner-optimization.cjs regenerated the public page from content/str-owner-guides/lookback.html. The existing generated text was already more cautious than the stale source. Initial live verification caught that the expanded new source article was overwritten.

Updated the actual fragment with the reviewed guide, original reconstruction and sign-direction example. Added a marker check to fail if the fragment is lost. The generator now reads explicit per-page review dates from the existing registry for visible dates and Article/WebPage metadata, retaining the existing default for other pages. No global freshness-date change.

The generator passed Node syntax validation. The prior AE release is live. The corrected Stratum generator must pass production build and live content verification in the task report. Original standalone corrections are retained to prevent stale material returning through another supported publishing path.
