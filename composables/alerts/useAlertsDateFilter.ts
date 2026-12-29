import { computed, nextTick, ref, type Ref, type ComputedRef } from "vue";
import type mapboxgl from "mapbox-gl";
import type { Feature } from "geojson";
import type { AlertsData, AlertsStatistics } from "@/types";
import {
  alertMapLayers,
  getAlertSourceFeatures,
  isAlertMapLayerId,
} from "@/utils/alertMapLayers";
import { filterAlertsStatisticsByDateRange } from "@/utils/alertsStatistics";

/**
 * Composable for managing alerts date range filtering.
 * Handles date range selection, filtering alerts data, and updating map sources.
 */
export function useAlertsDateFilter(
  map: Ref<mapboxgl.Map | undefined>,
  alertsData: Ref<AlertsData>,
  alertsStatistics: Ref<AlertsStatistics>,
  localAlertsData: Ref<Feature | AlertsData>,
  t: (key: string) => string,
) {
  const selectedDateRange = ref<[string, string] | undefined>();

  /**
   * Converts date strings from "MM-YYYY" format to "YYYYMM" format for comparison.
   * If the start or end date is "earlier", it substitutes with the earliest or twelve months before date.
   */
  const convertDates = (start: string, end: string) => {
    const convertToDate = (dateStr: string) => {
      const [month, year] = dateStr.split("-").map(Number);
      return (year * 100 + month).toString();
    };

    if (start === t("earlier")) {
      start = alertsStatistics.value.earliestAlertsDate;
    }

    if (end === t("earlier")) {
      end = alertsStatistics.value.twelveMonthsBefore;
    }

    const startDate = convertToDate(start);
    const endDate = convertToDate(end);

    return [startDate, endDate];
  };

  /**
   * Retrieves date options for selection, replacing earlier dates with "Earlier" if there are more than 12 dates.
   * @returns {string[]} - An array of date options.
   */
  const getDateOptions = () => {
    let dates = alertsStatistics.value.allDates;

    if (dates.length > 12) {
      const last12Dates = dates.slice(-12);
      dates = [t("earlier"), ...last12Dates];
    }

    return dates;
  };

  /**
   * Computes filtered data based on the selected date range.
   * If no date range is selected, returns the full alerts data.
   * @returns {Object} - The filtered alerts data.
   */
  const filteredData: ComputedRef<AlertsData> = computed(() => {
    if (!selectedDateRange.value) {
      return alertsData.value;
    }

    const [start, end] = selectedDateRange.value;
    const [startDate, endDate] = convertDates(start, end);

    const filterFeatures = (features: Feature[]) => {
      return features.filter((feature) => {
        const monthDetected = feature.properties
          ? feature.properties["YYYYMM"]
          : null;
        return monthDetected >= startDate && monthDetected <= endDate;
      });
    };

    return {
      mostRecentAlerts: {
        ...alertsData.value.mostRecentAlerts,
        features: filterFeatures(alertsData.value.mostRecentAlerts.features),
      },
      previousAlerts: {
        ...alertsData.value.previousAlerts,
        features: filterFeatures(alertsData.value.previousAlerts.features),
      },
      retroactiveAlerts: {
        ...alertsData.value.retroactiveAlerts,
        features: filterFeatures(alertsData.value.retroactiveAlerts.features),
      },
    };
  });

  const resolvedDateRange = computed<[string, string] | undefined>(() => {
    if (!selectedDateRange.value) return undefined;
    const [start, end] = selectedDateRange.value;
    const [startDate, endDate] = convertDates(start, end);
    return [startDate, endDate];
  });

  const filteredStatistics: ComputedRef<AlertsStatistics> = computed(() => {
    if (!resolvedDateRange.value) {
      return alertsStatistics.value;
    }
    const [startDate, endDate] = resolvedDateRange.value;
    return filterAlertsStatisticsByDateRange(
      alertsStatistics.value,
      startDate,
      endDate,
    );
  });

  /**
   * Handles changes in the selected date range, updating map layers to show features within the new range.
   * @param {[string, string]} newRange - The new date range as an array of start and end dates.
   */
  const handleDateRangeChanged = (newRange: [string, string]) => {
    // Extract start and end dates from newRange
    let [start, end] = newRange;

    if (start === t("earlier")) {
      start = alertsStatistics.value.earliestAlertsDate;
    }

    if (end === t("earlier")) {
      end = alertsStatistics.value.twelveMonthsBefore;
    }

    // Update the selected date range first so filteredData is computed correctly
    selectedDateRange.value = newRange;

    // Update the layers to only show features within the selected date range
    nextTick(() => {
      if (!map.value) return;

      // Update source data for all alert sources so clusters reflect filtered data.
      alertMapLayers.forEach(({ alertsKey, kind, sourceId }) => {
        const source = map.value!.getSource(sourceId) as mapboxgl.GeoJSONSource;
        if (!source) return;

        source.setData({
          type: "FeatureCollection",
          features: getAlertSourceFeatures(
            filteredData.value[alertsKey].features,
            kind,
          ),
        });
      });

      // Update layer filters for non-clustered features (still needed for unclustered points/centroids)
      map.value.getStyle().layers.forEach((layer) => {
        if (
          isAlertMapLayerId(layer.id) &&
          // Don't apply filters to cluster layers - they don't have feature properties
          !layer.id.includes("-cluster")
        ) {
          // For point and centroid layers, only need cluster exclusion filter
          // (date filtering is handled by source data update above)
          if (layer.id.endsWith("-point") || layer.id.endsWith("-centroids")) {
            map.value!.setFilter(layer.id, ["!", ["has", "point_count"]]);
          } else {
            // For polygon/linestring layers, remove filters (source data handles filtering)
            map.value!.setFilter(layer.id, null);
          }
        }
      });

      // Update localAlertsData to match the data with the selected date range
      localAlertsData.value = filteredData.value;
    });
  };

  /**
   * Resets the selected date range to null.
   */
  const resetDateRange = () => {
    selectedDateRange.value = undefined;
  };

  return {
    selectedDateRange,
    resolvedDateRange,
    filteredData,
    filteredStatistics,
    getDateOptions,
    handleDateRangeChanged,
    resetDateRange,
  };
}
