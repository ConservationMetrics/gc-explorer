import type pg from "pg";

import type {
  FeatureCollection,
  LineString,
  MultiLineString,
  MultiPolygon,
  Point,
  Polygon,
  Position,
} from "geojson";
import type {
  ExpressionSpecification,
  Map as MapboxMap,
  StyleSpecification,
} from "mapbox-gl";
export const viewTypes = ["alerts", "map", "gallery"] as const;

export type ViewType = (typeof viewTypes)[number];
// Reused for props/signatures; runtime list is also exposed via nuxt.config appConfig.viewTypes.

/**
 * Geometry type names allowed on warehouse rows (`g__type`) for this app’s map
 * and alerts pipelines. This is not an exhaustive GeoJSON enum (e.g. no
 * GeometryCollection); it matches what we persist and serve through
 * `buildMinimalFeatureCollection` and related paths.
 */
export const DATA_ENTRY_GEOMETRY_TYPES = [
  "Point",
  "LineString",
  "MultiLineString",
  "Polygon",
  "MultiPolygon",
] as const;

export type DataEntryGeometryType = (typeof DATA_ENTRY_GEOMETRY_TYPES)[number];

/** Supported GeoJSON geometry objects built from warehouse rows. */
export type DataEntryGeometry =
  | Point
  | LineString
  | MultiLineString
  | Polygon
  | MultiPolygon;

/** Coordinate arrays for {@link DataEntryGeometry} (Positions may include elevation). */
export type DataEntryGeometryCoordinates = DataEntryGeometry["coordinates"];

/**
 * Nested arrays as produced by `JSON.parse` of GeoJSON coordinates, before
 * structural validation. Elements are either numbers (inside a Position) or
 * nested coordinate arrays.
 */
export type GeoJsonCoordinateCandidate = (
  | number
  | GeoJsonCoordinateCandidate
)[];

/** JSON value shape returned by `JSON.parse` (excludes `undefined`). */
export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export type { Position };

export type DatabaseConnection = pg.Client | null;

export interface Database {
  query: <T = unknown>(
    _sql: string,
    _values?: unknown[],
    _callback?: (_err: Error, _result: { rows: T[] }) => void,
  ) => void;

  host?: string;
  user?: string;
  password?: string;
  port?: number;
  ssl?: boolean;

  close?: () => Promise<void>;
}

export type RouteLevelPermission = "anyone" | "guest" | "member" | "admin";

export type MapboxStyleConfig = string | StyleSpecification;

export interface ViewConfig {
  ALERT_RESOURCES?: string;
  COLOR_COLUMN?: string;
  EMBED_MEDIA?: string;
  FRONT_END_FILTERING?: string;
  FRONT_END_FILTER_COLUMN?: string;
  FRONT_END_FILTER_FIELD?: string;
  ICON_COLUMN?: string;
  LOGO_URL?: string;
  MAPBOX_3D?: boolean;
  MAPBOX_3D_TERRAIN_EXAGGERATION?: number;
  MAPBOX_BEARING?: number;
  MAPBOX_CENTER_LATITUDE?: string;
  MAPBOX_CENTER_LONGITUDE?: string;
  MAPBOX_PITCH?: number;
  MAPBOX_PROJECTION?: string;
  MAPBOX_BASEMAPS?: string; // JSON string of BasemapConfig[]
  MAPBOX_ZOOM?: number;
  SECONDARY_FILTER_VALUES?: string;
  MAP_LEGEND_LAYER_IDS?: string;
  MEDIA_BASE_PATH?: string;
  MEDIA_BASE_PATH_ALERTS?: string;
  MEDIA_BASE_PATH_ICONS?: string;
  MEDIA_COLUMN?: string;
  PLANET_API_KEY?: string;
  ROUTE_LEVEL_PERMISSION?: RouteLevelPermission; // Who can access this view: anyone, signed-in, member, or admin
  TIMESTAMP_COLUMN?: string; // Column used for date-range filtering (min/max) on map and gallery
  DATASET_TABLE?: string; // Display name for the dataset/table (e.g., "Fake Alerts" instead of "fake_alerts")
  VIEW_HEADER_IMAGE?: string; // Image source URL for the dataset card header background
  VIEW_DESCRIPTION?: string; // Description of the dataset/table
}

export type FunctionalColumnKey =
  | "COLOR_COLUMN"
  | "FRONT_END_FILTER_COLUMN"
  | "TIMESTAMP_COLUMN"
  | "MEDIA_COLUMN"
  | "ICON_COLUMN";

export type ViewConfigColumnValidation = {
  invalidSelections: Partial<Record<FunctionalColumnKey, string>>;
  isValid: boolean;
};

export const VIEW_CONFIG_MISSING_COLUMNS_ERROR =
  "VIEW_CONFIG_MISSING_COLUMNS" as const;

export type ConfiguredColumn = {
  field: FunctionalColumnKey;
  column: string;
};

export type ViewConfigMissingColumnsErrorData = {
  errorCode: typeof VIEW_CONFIG_MISSING_COLUMNS_ERROR;
  missing: ConfiguredColumn[];
  table: string;
};

export interface Views {
  [key: string]: ViewConfig;
}

export type RecordFetchQuery = {
  view_type?: ViewType;
  primary_dataset?: string;
};

export const SECONDARY_DATASET_VIEW_TYPES = [
  "alerts",
  "map",
] as const satisfies readonly ViewType[];

/** Whether a view type can reference a companion warehouse table. */
export const supportsSecondaryDataset = (
  viewType: ViewType | undefined,
): boolean =>
  viewType !== undefined &&
  SECONDARY_DATASET_VIEW_TYPES.some((type) => type === viewType);

export type AllowedFileExtensions = {
  audio: string[];
  image: string[];
  video: string[];
};

export type GalleryMediaType = "audio" | "image" | "video";

export type MediaTypeFilterValue = GalleryMediaType | "none";

export type ConfigRow = {
  view_id?: number;
  view_name?: string | null;
  view_type?: ViewType | null;
  primary_dataset: string;
  secondary_dataset?: string | null;
  view_config: string;
};

export type ViewConfigRow = {
  viewId: number;
  viewName: string;
  viewType: ViewType;
  primaryDataset: string;
  secondaryDataset?: string | null;
  viewConfig: ViewConfig;
};

export type PublicViewRow = Pick<
  ViewConfigRow,
  "primaryDataset" | "viewId" | "viewType"
>;

export type CreateViewBody = {
  primaryDataset: string;
  secondaryDataset?: string | null;
  viewConfig?: ViewConfig;
  viewType: ViewType;
};

export type UpdateViewBody = {
  secondaryDataset?: string | null;
  viewConfig: ViewConfig;
};

export type WarehouseTablesResponse = {
  geospatialTables: string[];
  tables: string[];
};

/** Rows may omit a declared column, which is stored as NULL. */
export type WarehouseTestTable = {
  columns: string[];
  rows: Record<string, string | null>[];
};

export type ApiTestViewInput = {
  secondaryTable?: WarehouseTestTable;
  table: WarehouseTestTable;
  viewConfig: ViewConfig;
  viewType: ViewType;
};

export type ApiTestView = {
  primaryDataset: string;
  secondaryDataset: string | null;
  viewType: ViewType;
};

export type ViewTables = {
  primaryTable: string;
  secondaryTable: string | null;
};

export type ColumnEntry = {
  original_column: string;
  sql_column: string;
};

export type DatasetColumnsResponse = {
  columns: ColumnEntry[];
  table: string;
};

export type DataEntry = Record<string, string> & {
  normalizedId?: number;
};

export type FetchDataOptions = {
  mainColumns: string[];
  limit?: number;
  includeColumnsData?: boolean;
  includeMetadata?: boolean;
  columnsTableColumns?: string[];
  metadataColumns?: string[];
};

export type Dataset = Array<DataEntry>;

export type FilterValues = Array<string>;
export interface Basemap {
  id: string;
  style?: MapboxStyleConfig;
  url?: string;
  monthYear?: string;
  access_token?: string;
}

export interface BasemapConfig {
  name: string;
  style: MapboxStyleConfig;
  access_token: string;
  isDefault?: boolean;
}

export type ParsedBasemaps = {
  basemaps: BasemapConfig[];
  defaultMapboxStyle?: MapboxStyleConfig;
  defaultAccessToken?: string;
};

export interface BasemapOption {
  id: string;
  name: string;
  style?: MapboxStyleConfig;
  monthYear?: string;
}

export interface MapStyle {
  name: string;
  style?: {
    version: number;
    sources: unknown;
    layers: unknown[];
  };
  url?: string;
}

export type MapLegendItem = {
  id: string;
  color: string;
  name: string;
  type: string;
  visible: boolean;
  iconUrl?: string;
};

export type AlertsMetadata = {
  data_source: string;
  type_alert: string;
  month: number;
  year: number;
  day?: number;
  total_alerts: string;
  description_alerts: string;
  territory: string;
};

export type AlertsData = {
  mostRecentAlerts: FeatureCollection;
  previousAlerts: FeatureCollection;
  /** Late arrivals (`RT_` alert IDs) from the proprietary provider. */
  retroactiveAlerts: FeatureCollection;
};

export type HaloEntry = {
  map: MapboxMap;
  id: string;
};

export type PulsingHaloLayerOptions = {
  unclusteredRadius: number;
  clusterRadius: ExpressionSpecification;
  maxzoom?: number;
};

export type AlertsPerMonth = Record<string, number>;

export type AlertsStatistics = {
  territory: string;
  typeOfAlerts: string[];
  dataProviders: string[];
  alertDetectionRange: string;
  allDates: string[];
  earliestAlertsDate: string;
  recentAlertsDate: string;
  recentAlertsNumber: number;
  alertsTotal: number;
  alertsPerMonth: AlertsPerMonth;
  hectaresTotal: string | null;
  hectaresPerMonth: AlertsPerMonth | null;
  twelveMonthsBefore: string;
};

export type MapStatistics = {
  totalFeatures: number;
  dateRange?: string;
};

export const Role = {
  SignedIn: 0, // Signed in but no elevated access
  Guest: 1, // Signed in with guest permissions (old "unrestricted")
  Member: 2, // Signed in with member permissions
  Admin: 3, // Signed in with admin permissions
} as const;

export type Role = (typeof Role)[keyof typeof Role];

export type SupportedLocale = "en" | "es" | "pt" | "nl";

export interface User {
  auth0: string;
  roles?: Array<{ id: string; name: string; description: string }>;
  userRole?: Role;
}
export interface ToastEmits {
  (e: "close"): void;
}
export interface ToastOptions {
  type?: "success" | "error" | "warning" | "info";
  title: string;
  message?: string;
  duration?: number;
  visible?: boolean;
  position?:
    | "top-left"
    | "top-center"
    | "top-right"
    | "bottom-left"
    | "bottom-center"
    | "bottom-right";
}

// Annotated Collections Types
export interface AnnotatedCollection {
  id: string;
  name: string;
  description?: string;
  collection_type: "incident" | "wildlife_sighting" | "research_plot";
  created_by?: string; // Optional: only set when auth0 is available
  created_at: string;
  updated_at: string;
  metadata: Record<string, string | number | boolean>;
}

export interface Incident {
  collection_id: string;
  parent_alerts_table?: string;
  incident_type?: string;
  responsible_party?: string;
  impact_description?: string;
  status: "suspected" | "validated" | "resolved";
  is_active: boolean;
  supporting_evidence?: {
    photos?: string[];
    documents?: string[];
    testimonies?: string[];
  };
}

export type FeatureType = "alert" | "secondary";

export const isSecondaryFeatureType = (
  featureType: FeatureType | string | undefined,
): boolean => featureType === "secondary";

export interface CollectionEntryInput {
  source_table: string;
  source_id: string;
  feature_type: FeatureType;
  notes?: string;
}

export interface CollectionEntry {
  id: string;
  collection_id: string;
  source_table: string;
  source_id: string;
  source_data: Record<string, string | number | boolean>;
  added_by: string;
  added_at: string;
  notes?: string;
}

export interface CollectionStatistics {
  total_entries: number;
  source_tables: string[];
  date_range: {
    start: string;
    end: string;
  };
  spatial_extent?: {
    bounds: [number, number, number, number]; // [minLng, minLat, maxLng, maxLat]
  };
}

/** Map center and zoom restored from or written to the URL. */
export type MapCamera = {
  lat: number;
  lng: number;
  zoom: number;
};

/** Serialized `lat`, `lng`, and `zoom` query values. */
export type MapCameraQuery = {
  lat: string;
  lng: string;
  zoom: string;
};

export const MAP_CAMERA_QUERY_KEYS = ["lat", "lng", "zoom"] as const;

export type MapCameraQueryKey = (typeof MAP_CAMERA_QUERY_KEYS)[number];

/**
 * Feature ids that own the map camera on load. When any of these are present,
 * camera query params do not restore the view.
 */
export const MAP_FEATURE_ID_QUERY_KEYS = [
  "alertId",
  "incidentId",
  "secondaryDocId",
  "mapeoDocId",
  "featureId",
] as const;

export type MapFeatureIdQueryKey = (typeof MAP_FEATURE_ID_QUERY_KEYS)[number];

/** `GET /_info`. `tag` is empty outside image builds. `startedAt` is process boot. */
export interface DeployInfo {
  tag: string;
  commit: string;
  buildId: string;
  startedAt: string;
}
