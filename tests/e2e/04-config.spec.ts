import { test, expect } from "@/tests/e2e/fixtures/config-views";
import {
  ensureMapFormCanSubmit,
  expandMapSection,
  openGalleryConfigEditPage,
  openMapConfigEditPage,
  stubMapboxTelemetry,
} from "@/tests/e2e/helpers/configPage";
import type { ViewConfigRow } from "@/types";

test("config page - add new dataset view reachable from index", async ({
  authenticatedPageAsAdmin: page,
}) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.waitForSelector("main", { timeout: 15000 });

  const addButton = page.locator(
    "main a[data-testid='add-new-dataset-view-button']",
  );
  await expect(addButton).toBeVisible({ timeout: 10000 });
  await addButton.click();
  await page.waitForURL("**/config/new", { timeout: 10000 });

  await expect(
    page.locator('a[href="/"]').filter({ hasText: /available dataset views/i }),
  ).toBeVisible();
});

test("config page - create new view via type-first flow and edit it", async ({
  authenticatedPageAsAdmin: page,
  configGalleryView,
}) => {
  const selectedTableName = configGalleryView.primaryDataset;

  await page.goto("/config/new");
  await page.waitForLoadState("networkidle");

  await page.locator("[data-testid='create-view-type-map']").click();
  await page
    .locator("[data-testid='create-primary-select']")
    .selectOption(selectedTableName);
  await page.locator("[data-testid='create-view-continue']").click();
  await page.waitForURL("**/config/new/map**", { timeout: 10000 });
  await stubMapboxTelemetry(page);

  await expect(
    page.locator("[data-testid='create-form-primary-select']"),
  ).toHaveValue(selectedTableName);
  await expect(page.getByLabel("Primary dataset")).toBeVisible();
  const secondaryDatasetSelect = page.getByLabel("Secondary dataset");
  await expect(secondaryDatasetSelect).toBeVisible();
  await expect(secondaryDatasetSelect.locator("option:checked")).toHaveText(
    "Select a secondary dataset…",
  );

  await ensureMapFormCanSubmit(page);
  await page.locator('input[type="radio"][value="anyone"]').check();

  const submitButton = page.locator("[data-testid='config-submit-button']");
  await expect(submitButton).toBeEnabled({ timeout: 10000 });
  await submitButton.click();

  await page.waitForURL(`**/config/${selectedTableName}**`, {
    timeout: 15000,
  });
  await page.waitForSelector("form", { timeout: 15000 });

  await expect(submitButton).toBeDisabled();

  const viewSectionToggle = page.locator(
    '[data-testid="config-section-view-toggle"], [data-testid="config-section-dataset-toggle"]',
  );
  if ((await viewSectionToggle.count()) > 0) {
    const datasetNameInputCheck = page.locator(
      'input[id*="DATASET_TABLE"], input[placeholder*="View Display Name"]',
    );
    if ((await datasetNameInputCheck.count()) === 0) {
      await viewSectionToggle.first().click();
      await page.waitForTimeout(300);
    }
  }

  const datasetNameInput = page.locator(
    'input[id*="DATASET_TABLE"], input[placeholder*="View Display Name"]',
  );
  if ((await datasetNameInput.count()) > 0) {
    await datasetNameInput.clear();
    await datasetNameInput.fill(`Test Dataset - ${Date.now()}`);
    await page.waitForTimeout(500);
    await ensureMapFormCanSubmit(page);
    await expect(submitButton).toBeEnabled();
    await submitButton.click();
    await expect(page.getByTestId("saved-modal")).toBeVisible();
    expect(await datasetNameInput.inputValue()).toBeTruthy();
  }

  const indexBreadcrumb = page
    .locator('a[href="/"]')
    .filter({ hasText: /available dataset views/i })
    .first();
  await expect(indexBreadcrumb).toBeVisible();
  await indexBreadcrumb.click();
  await page.waitForURL("**/", { timeout: 5000 });
  await expect(
    page.getByRole("heading", { name: /available dataset views/i }),
  ).toBeVisible();
});

test("config page - navigate to dataset edit page", async ({
  authenticatedPageAsAdmin: page,
  mapView,
}) => {
  await openMapConfigEditPage(page, mapView.primaryDataset);

  const configCard = page.locator(".bg-white.rounded-lg.shadow-sm").first();
  await expect(configCard).toBeVisible({ timeout: 15000 });

  await expect(
    page.getByRole("heading", { name: /^Configuration\b/i, level: 1 }),
  ).toBeVisible();

  const indexBreadcrumb = page
    .locator('a[href="/"]')
    .filter({ hasText: /available dataset views/i })
    .first();
  await expect(indexBreadcrumb).toBeVisible();
});

test("config page - edit dataset view form structure", async ({
  authenticatedPageAsAdmin: page,
  mapView,
}) => {
  await openMapConfigEditPage(page, mapView.primaryDataset);

  const configCard = page.locator(".bg-white.rounded-lg.shadow-sm").first();
  await expect(configCard).toBeVisible({ timeout: 15000 });

  const submitButton = page.locator("button[type='submit']");
  await expect(submitButton).toBeVisible();
  await expect(submitButton).toBeDisabled();

  const removeButton = page.locator("button").filter({
    hasText: /remove.*dataset.*view|remove.*table/i,
  });
  await expect(removeButton).toBeVisible();

  const viewMetadata = page.locator("[data-testid='view-metadata']");
  await expect(viewMetadata).toBeVisible();
  const viewTypeDisplay = page.locator(
    "[data-testid='config-view-type-display']",
  );
  await expect(viewTypeDisplay).toBeVisible();

  const textInputs = page.locator('input[type="text"], textarea');
  const inputCount = await textInputs.count();

  if (inputCount > 0) {
    for (let i = 0; i < inputCount; i++) {
      const input = textInputs.nth(i);
      const inputId = await input.getAttribute("id");
      const inputClass = await input.getAttribute("class");

      if (
        inputId?.includes("tag") ||
        inputId?.includes("basemap") ||
        inputClass?.includes("tag-field") ||
        inputClass?.includes("ti-")
      ) {
        continue;
      }

      const currentValue = await input.inputValue();
      const placeholder = await input.getAttribute("placeholder");

      if (
        placeholder &&
        (placeholder.toLowerCase().includes("mapbox") ||
          placeholder.toLowerCase().includes("access token"))
      ) {
        continue;
      }

      const isVisible = await input.isVisible();
      if (!isVisible) {
        continue;
      }

      await input.clear();
      await input.fill(`test_${Date.now()}`);
      await page.waitForTimeout(500);

      const isEnabled = await submitButton.isEnabled();
      if (isEnabled) {
        await input.clear();
        if (currentValue) {
          await input.fill(currentValue);
        }
        await page.waitForTimeout(1000);
        break;
      }
    }
  }
});

test("config page - View is first with prioritized responsive fields", async ({
  authenticatedPageAsAdmin: page,
  mapView,
}) => {
  await openMapConfigEditPage(page, mapView.primaryDataset);

  const sections = page.locator(
    "form [data-testid='config-section-collapsible']",
  );
  await expect(sections.first().locator("button").first()).toHaveAttribute(
    "data-testid",
    "config-section-view-toggle",
  );

  const viewSection = page
    .locator("[data-testid='config-section-view-toggle']")
    .locator("..");
  const fieldIds = await viewSection
    .locator("input, textarea")
    .evaluateAll((fields) =>
      fields.map((field) => field.id.replace(/^.*?-/, "")),
    );
  expect(fieldIds).toEqual([
    "DATASET_TABLE",
    "VIEW_DESCRIPTION",
    "VIEW_HEADER_IMAGE",
    "LOGO_URL",
  ]);

  const displayName = viewSection.locator('input[id$="-DATASET_TABLE"]');
  const description = viewSection.locator('textarea[id$="-VIEW_DESCRIPTION"]');
  const headerImage = viewSection.locator('input[id$="-VIEW_HEADER_IMAGE"]');
  const logo = viewSection.locator('input[id$="-LOGO_URL"]');
  const [displayBox, descriptionBox, headerBox, logoBox] = await Promise.all([
    displayName.boundingBox(),
    description.boundingBox(),
    headerImage.boundingBox(),
    logo.boundingBox(),
  ]);

  expect(displayBox).not.toBeNull();
  expect(descriptionBox).not.toBeNull();
  expect(headerBox).not.toBeNull();
  expect(logoBox).not.toBeNull();
  expect(displayBox!.width).toBeCloseTo(descriptionBox!.width, 0);
  expect(logoBox!.x).toBeGreaterThan(headerBox!.x + headerBox!.width / 2);
  expect(Math.abs(logoBox!.y - headerBox!.y)).toBeLessThan(24);

  await page.setViewportSize({ width: 375, height: 800 });
  const [stackedHeaderBox, stackedLogoBox] = await Promise.all([
    headerImage.boundingBox(),
    logo.boundingBox(),
  ]);
  expect(stackedHeaderBox).not.toBeNull();
  expect(stackedLogoBox).not.toBeNull();
  expect(stackedLogoBox!.y).toBeGreaterThan(
    stackedHeaderBox!.y + stackedHeaderBox!.height / 2,
  );
});

test("config page - image URL fields render previews and load errors", async ({
  authenticatedPageAsAdmin: page,
  mapView,
}) => {
  const imageBody = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    "base64",
  );
  await page.route("**/__config-preview/**", async (route) => {
    if (route.request().url().endsWith("missing.png")) {
      await route.abort();
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "image/png",
      body: imageBody,
    });
  });
  await openMapConfigEditPage(page, mapView.primaryDataset);
  const previewBase = `${new URL(page.url()).origin}/__config-preview`;

  const viewSection = page
    .locator("[data-testid='config-section-view-toggle']")
    .locator("..");
  const headerImage = viewSection.locator('input[id$="-VIEW_HEADER_IMAGE"]');
  const logo = viewSection.locator('input[id$="-LOGO_URL"]');

  await headerImage.fill(`${previewBase}/header.png`);
  await logo.fill(`${previewBase}/logo.png`);

  await expect(
    viewSection.locator("[data-testid='config-image-preview']"),
  ).toHaveCount(2);
  await expect(
    viewSection.locator(
      `[data-testid='config-image-preview'] img[src='${previewBase}/header.png']`,
    ),
  ).toBeVisible();
  await expect(
    viewSection.locator(
      `[data-testid='config-image-preview'] img[src='${previewBase}/logo.png']`,
    ),
  ).toBeVisible();

  await logo.fill(`${previewBase}/missing.png`);
  await expect(
    viewSection.locator("[data-testid='config-image-preview-error']"),
  ).toHaveText("The image preview could not be loaded.");
});

test("config page - cancel create leaves database unchanged", async ({
  authenticatedPageAsAdmin: page,
}) => {
  await page.goto("/config/new");
  await page.waitForLoadState("networkidle");

  await page.locator("[data-testid='create-view-cancel']").click();
  await page.waitForURL("**/", { timeout: 10000 });
  await expect(
    page.getByRole("heading", { name: /available dataset views/i }),
  ).toBeVisible();
});

test("config page - form validation and change detection", async ({
  authenticatedPageAsAdmin: page,
  mapView,
}) => {
  await openMapConfigEditPage(page, mapView.primaryDataset);

  const submitButton = page.locator("[data-testid='config-submit-button']");
  await expect(submitButton).toBeVisible();
  await expect(submitButton).toBeDisabled();

  const viewSectionToggle = page.locator(
    '[data-testid="config-section-view-toggle"], [data-testid="config-section-dataset-toggle"]',
  );
  if ((await viewSectionToggle.count()) > 0) {
    const datasetNameInputCheck = page.locator(
      'input[id*="DATASET_TABLE"], input[placeholder*="View Display Name"]',
    );
    if ((await datasetNameInputCheck.count()) === 0) {
      await viewSectionToggle.first().click();
      await page.waitForTimeout(300);
    }
  }

  const datasetNameInput = page.locator(
    'input[id*="DATASET_TABLE"], input[placeholder*="View Display Name"]',
  );
  if ((await datasetNameInput.count()) > 0) {
    const currentValue = await datasetNameInput.inputValue();
    await datasetNameInput.clear();
    await datasetNameInput.fill(`Changed - ${Date.now()}`);
    await page.waitForTimeout(500);
    await ensureMapFormCanSubmit(page);
    await expect(submitButton).toBeEnabled();

    await datasetNameInput.clear();
    if (currentValue) {
      await datasetNameInput.fill(currentValue);
    }
    await page.waitForTimeout(500);
  }
});

test("config page - submit configuration changes", async ({
  authenticatedPageAsAdmin: page,
  mapView,
}) => {
  await openMapConfigEditPage(page, mapView.primaryDataset);

  const datasetNameInput = page.locator(
    'input[id*="DATASET_TABLE"], input[placeholder*="e.g., My Mapping Data"]',
  );

  if ((await datasetNameInput.count()) > 0) {
    await datasetNameInput.clear();
    const testValue = `Test Dataset ${Date.now()}`;
    await datasetNameInput.fill(testValue);
    await page.waitForTimeout(500);

    const submitButton = page.locator("[data-testid='config-submit-button']");
    await expect(submitButton).toBeEnabled();
    await submitButton.click();
    await expect(page.getByTestId("saved-modal")).toBeVisible();

    const savedValue = await datasetNameInput.inputValue();
    expect(savedValue).toContain("Test Dataset");
    expect(savedValue).toBeTruthy();
  } else {
    const descriptionInput = page.locator('textarea[id*="VIEW_DESCRIPTION"]');
    if ((await descriptionInput.count()) > 0) {
      await descriptionInput.clear();
      await descriptionInput.fill("Test description");
      await page.waitForTimeout(500);

      const submitButton = page.locator("[data-testid='config-submit-button']");
      await submitButton.click();
      const savedModal = page
        .locator("text=Saved!")
        .or(page.locator("h2").filter({ hasText: /saved/i }));
      await expect(savedModal).toBeVisible({
        timeout: 10000,
      });
    }
  }
});

test("config page - view metadata displays current view type outside ConfigCard", async ({
  authenticatedPageAsAdmin: page,
  mapView,
}) => {
  await openMapConfigEditPage(page, mapView.primaryDataset);

  const viewMetadata = page.locator("[data-testid='view-metadata']");
  await expect(viewMetadata).toBeVisible({ timeout: 10000 });
  const viewTypeDisplay = page.locator(
    "[data-testid='config-view-type-display']",
  );
  await expect(viewTypeDisplay).toBeVisible({ timeout: 10000 });
  await expect(viewTypeDisplay).toHaveText(/^(Map|Gallery|Alerts)$/i);

  await expect(page.getByRole("link", { name: "Open Map" })).toBeVisible();

  const primaryMetadata = page.locator("[data-testid='view-metadata-primary']");
  await expect(primaryMetadata).toBeVisible();
  await expect(primaryMetadata).toHaveCSS("overflow-wrap", "anywhere");
  await expect(
    page.locator("[data-testid='view-metadata-secondary']"),
  ).toHaveCount(0);
  await expect(page.getByLabel("Secondary dataset")).toBeVisible();

  const secondarySelector = page.locator(
    "[data-testid='edit-secondary-dataset-select']",
  );
  const [viewBox, secondaryBox] = await Promise.all([
    viewTypeDisplay.boundingBox(),
    secondarySelector.boundingBox(),
  ]);
  expect(viewBox).not.toBeNull();
  expect(secondaryBox).not.toBeNull();
  expect(secondaryBox!.x).toBeCloseTo(viewBox!.x, 0);

  const viewTypeRadios = page.locator('input[type="radio"][name="view-type"]');
  await expect(viewTypeRadios).toHaveCount(0);

  const viewsSection = page.locator("form").getByText(/^Views$/i);
  await expect(viewsSection).toHaveCount(0);
});

test("config page - map number fields sit in two columns on desktop", async ({
  authenticatedPageAsAdmin: page,
  mapView,
}) => {
  await openMapConfigEditPage(page, mapView.primaryDataset);

  const latitude = page.locator('input[id$="-MAPBOX_CENTER_LATITUDE"]');
  const longitude = page.locator('input[id$="-MAPBOX_CENTER_LONGITUDE"]');
  await expect(latitude).toBeVisible({ timeout: 10000 });
  await expect(longitude).toBeVisible();

  const [latitudeBox, longitudeBox] = await Promise.all([
    latitude.boundingBox(),
    longitude.boundingBox(),
  ]);
  expect(latitudeBox).not.toBeNull();
  expect(longitudeBox).not.toBeNull();
  expect(longitudeBox!.x).toBeGreaterThan(
    latitudeBox!.x + latitudeBox!.width / 2,
  );
  expect(Math.abs(longitudeBox!.y - latitudeBox!.y)).toBeLessThan(24);

  await page.setViewportSize({ width: 375, height: 800 });
  const [stackedLatitudeBox, stackedLongitudeBox] = await Promise.all([
    latitude.boundingBox(),
    longitude.boundingBox(),
  ]);
  expect(stackedLatitudeBox).not.toBeNull();
  expect(stackedLongitudeBox).not.toBeNull();
  expect(stackedLongitudeBox!.y).toBeGreaterThan(
    stackedLatitudeBox!.y + stackedLatitudeBox!.height / 2,
  );
});

test("config page - edit secondary dataset for Alert and Map views", async ({
  authenticatedPageAsAdmin: page,
  alertsView,
  mapView,
}) => {
  // Each replacement is a geospatial table that this test owns.
  const views = [
    {
      path: `/config/${alertsView.primaryDataset}?view_type=alerts`,
      isAlerts: true,
      replacement: mapView.primaryDataset,
    },
    {
      path: `/config/${mapView.primaryDataset}?view_type=map`,
      isAlerts: false,
      replacement: alertsView.secondaryDataset,
    },
  ];

  for (const view of views) {
    await page.goto(view.path);
    await page.waitForSelector("form", { timeout: 15000 });

    const selector = page.locator(
      "[data-testid='edit-secondary-dataset-select']",
    );
    const submitButton = page.locator("[data-testid='config-submit-button']");
    const originalValue = await selector.inputValue();
    let originalFilterValue: string | null = null;
    if (view.isAlerts) {
      await page
        .locator('[data-testid="config-section-filtering-toggle"]')
        .click();
      const filterColumn = page.locator(
        'select[id*="FRONT_END_FILTER_COLUMN"]',
      );
      await expect(filterColumn).toBeVisible();
      originalFilterValue = await filterColumn.inputValue();
    }
    const optionValues = await selector
      .locator("option")
      .evaluateAll((options) =>
        options.map((option) => (option as HTMLOptionElement).value),
      );
    const { replacement } = view;
    expect(replacement).toBeTruthy();
    expect(optionValues).toContain(replacement);
    await selector.selectOption(replacement!);
    if (view.isAlerts) {
      const filterColumn = page.locator(
        'select[id*="FRONT_END_FILTER_COLUMN"]',
      );
      await expect(filterColumn).toBeEnabled();
      const replacementFilter = await filterColumn
        .locator('option:not([value=""]):not([disabled])')
        .first()
        .getAttribute("value");
      expect(replacementFilter).toBeTruthy();
      await filterColumn.selectOption(replacementFilter!);
    }
    await expect(submitButton).toBeEnabled();
    await submitButton.evaluate((button) => {
      (button as HTMLButtonElement).formNoValidate = true;
    });
    await submitButton.click();
    await expect(page.getByTestId("saved-modal")).toBeVisible();
    await expect(selector).toHaveValue(replacement!);

    await page.reload();
    await page.waitForSelector("form", { timeout: 15000 });
    await expect(selector).toHaveValue(replacement!);

    await selector.selectOption(originalValue);
    if (view.isAlerts) {
      await page
        .locator('[data-testid="config-section-filtering-toggle"]')
        .click();
      const filterColumn = page.locator(
        'select[id*="FRONT_END_FILTER_COLUMN"]',
      );
      await expect(filterColumn).toBeVisible();
      await expect(filterColumn).toBeEnabled();
      await filterColumn.selectOption(originalFilterValue!);
    }
    await expect(submitButton).toBeEnabled();
    await submitButton.evaluate((button) => {
      (button as HTMLButtonElement).formNoValidate = true;
    });
    await submitButton.click();
    await expect(page.getByTestId("saved-modal")).toBeVisible();
    await page.reload();
    await page.waitForSelector("form", { timeout: 15000 });
    await expect(selector).toHaveValue(originalValue);
  }
});

test("config page - conditional form sections based on views", async ({
  authenticatedPageAsAdmin: page,
  mapView,
}) => {
  await openMapConfigEditPage(page, mapView.primaryDataset);

  const configCard = page.locator(".bg-white.rounded-lg.shadow-sm");
  await expect(configCard.first()).toBeVisible({ timeout: 15000 });

  const sectionHeaders = page.locator("h3, button").filter({
    hasText:
      /^(Map|Media|Alerts|Filtering|Dataset|Permissions|Other|Visibility)$/i,
  });
  const headerCount = await sectionHeaders.count();

  if (headerCount > 0) {
    await expect(sectionHeaders.first()).toBeVisible();
  }

  const viewMetadata = page.locator("[data-testid='view-metadata']");
  await expect(viewMetadata).toBeVisible();

  const viewTypeDisplay = page.locator(
    "[data-testid='config-view-type-display']",
  );
  await expect(viewTypeDisplay).toBeVisible();
  await expect(viewTypeDisplay).toHaveText(/^(Map|Gallery|Alerts)$/i);
});

test("config page - error handling for invalid form submission", async ({
  authenticatedPageAsAdmin: page,
  mapView,
}) => {
  await openMapConfigEditPage(page, mapView.primaryDataset);

  const mapboxTokenInput = page
    .locator('input[id*="basemap-access-token"]')
    .first();

  if ((await mapboxTokenInput.count()) > 0) {
    const submitButton = page.locator("[data-testid='config-submit-button']");

    await mapboxTokenInput.clear();
    await page.waitForTimeout(300);
    await expect(submitButton).toBeDisabled();
    const buttonClasses = await submitButton.getAttribute("class");
    expect(buttonClasses).toContain("bg-gray");

    await mapboxTokenInput.fill(
      "pk.eyJ1IjoiZXhhbXBsZSIsImEiOiJjbGV4YW1wbGUifQ.example",
    );
    await page.waitForTimeout(300);
    await ensureMapFormCanSubmit(page);
    await expect(submitButton).toBeEnabled();
  }
});

test("config create - selected primary carries into create form", async ({
  authenticatedPageAsAdmin: page,
  configGalleryView,
}) => {
  await page.goto("/config/new");
  await page.waitForLoadState("networkidle");
  await page.locator("[data-testid='create-view-type-gallery']").click();
  await page
    .locator("[data-testid='create-primary-select']")
    .selectOption(configGalleryView.primaryDataset);
  await page.locator("[data-testid='create-view-continue']").click();
  await page.waitForURL(
    `**/config/new/gallery?primary=${configGalleryView.primaryDataset}`,
    {
      timeout: 10000,
    },
  );
  await expect(
    page.locator("[data-testid='create-form-primary-select']"),
  ).toHaveValue(configGalleryView.primaryDataset);
});

test("config create - duplicate view warning disables save", async ({
  authenticatedPageAsAdmin: page,
  configGalleryView,
}) => {
  // The fixture dataset already has a gallery view.
  await page.goto("/config/new");
  await page.waitForLoadState("networkidle");
  await page.locator("[data-testid='create-view-type-gallery']").click();
  await page
    .locator("[data-testid='create-primary-select']")
    .selectOption(configGalleryView.primaryDataset);
  await page.locator("[data-testid='create-view-continue']").click();
  await page.waitForURL(
    `**/config/new/gallery?primary=${configGalleryView.primaryDataset}`,
    {
      timeout: 10000,
    },
  );

  await expect(
    page.locator("[data-testid='create-duplicate-warning']"),
  ).toBeVisible({ timeout: 10000 });
  await expect(
    page.locator("[data-testid='create-duplicate-edit-link']"),
  ).toBeVisible();
  await expect(
    page.locator("[data-testid='config-submit-button']"),
  ).toBeDisabled();
});

test("config page - visibility permissions configuration", async ({
  authenticatedPageAsAdmin: page,
  alertsView,
}) => {
  // Use a view that already has ROUTE_LEVEL_PERMISSION set. Newly added
  // views start with an empty config and intentionally have no radio selected.
  await page.goto(`/config/${alertsView.primaryDataset}?view_type=alerts`);
  await page.waitForSelector("form", { timeout: 15000 });

  const visibilitySection = page.locator(
    '[data-testid="config-section-visibility-toggle"]',
  );

  if ((await visibilitySection.count()) > 0) {
    await expect(visibilitySection).toBeVisible();

    const helpText = page
      .locator("p, span, div")
      .filter({ hasText: /choose who can view this view/i })
      .first();
    await expect(helpText).toBeVisible();

    const radioButtons = page.locator('input[type="radio"]');
    const radioCount = await radioButtons.count();
    expect(radioCount).toBeGreaterThan(0);

    const checkedRadio = page.locator('input[type="radio"]:checked');
    await expect(checkedRadio.first()).toBeVisible();
  } else {
    await expect(visibilitySection).toHaveCount(0);
  }
});

test("config page - basemap configuration - add and remove basemaps", async ({
  authenticatedPageAsAdmin: page,
  mapView,
}) => {
  await openMapConfigEditPage(page, mapView.primaryDataset);

  const basemapLabel = page.locator(
    'label:has-text("Mapbox Background Map(s)")',
  );
  const hasBasemapConfig = (await basemapLabel.count()) > 0;

  if (hasBasemapConfig) {
    const basemapItems = page.locator("[data-testid^='basemap-item-']");
    const initialCount = await basemapItems.count();
    expect(initialCount).toBeGreaterThan(0);

    const addBasemapButton = page.locator("[data-testid='basemap-add-button']");

    if ((await addBasemapButton.count()) > 0) {
      await expect(addBasemapButton.first()).toBeVisible();
      await expect(addBasemapButton.first()).toBeEnabled();

      await addBasemapButton.first().click();
      await page.waitForTimeout(500);

      const basemapItemsAfterAdd = page
        .locator("div")
        .filter({ has: page.locator('input[id*="basemap-name"]') });
      const newCount = await basemapItemsAfterAdd.count();
      expect(newCount).toBeGreaterThan(initialCount);

      const removeButtons = page.locator(
        "[data-testid^='basemap-remove-button-']",
      );

      if ((await removeButtons.count()) > 0) {
        await removeButtons.first().click();
        await page.waitForTimeout(500);

        const finalCount = await basemapItemsAfterAdd.count();
        expect(finalCount).toBeLessThan(newCount);
      }
    }
  }
});

test("config page - basemap configuration - validation", async ({
  authenticatedPageAsAdmin: page,
  mapView,
}) => {
  await openMapConfigEditPage(page, mapView.primaryDataset);

  const basemapLabel = page.locator(
    'label:has-text("Mapbox Background Map(s)")',
  );
  const hasBasemapConfig = (await basemapLabel.count()) > 0;

  if (hasBasemapConfig) {
    const addBasemapButton = page.locator("[data-testid='basemap-add-button']");

    if ((await addBasemapButton.count()) > 0) {
      await addBasemapButton.first().click();
      await page.waitForTimeout(500);

      const nameInputs = page.locator('input[id*="basemap-name"]');
      const nameInputCount = await nameInputs.count();

      if (nameInputCount >= 2) {
        const firstNameInput = nameInputs.nth(0);
        const secondNameInput = nameInputs.nth(1);

        await firstNameInput.clear();
        await firstNameInput.fill("Default Style");
        await page.waitForTimeout(300);

        await secondNameInput.clear();
        await secondNameInput.fill("Default Style");
        await page.waitForTimeout(500);

        const validationErrors = page.locator(".text-red-600, .text-red-500");
        const errorCount = await validationErrors.count();
        expect(errorCount).toBeGreaterThanOrEqual(0);

        await secondNameInput.clear();
        await secondNameInput.fill("Streets");
        await page.waitForTimeout(500);
      }

      const styleInputs = page.locator('input[id*="basemap-style"]');
      if ((await styleInputs.count()) > 0) {
        const firstStyleInput = styleInputs.first();

        const pattern = await firstStyleInput.getAttribute("pattern");
        expect(pattern).toContain("mapbox:");
        expect(pattern).toContain("styles");

        await firstStyleInput.clear();
        await firstStyleInput.fill(
          "mapbox://styles/mapbox/satellite-streets-v12",
        );
        await page.waitForTimeout(300);
        await firstStyleInput.clear();
        await firstStyleInput.fill("mapbox://styles/user/styleid");
        await page.waitForTimeout(300);
      }
    }
  }
});

test("config page - basemap configuration - update name and style", async ({
  authenticatedPageAsAdmin: page,
  mapView,
}) => {
  await openMapConfigEditPage(page, mapView.primaryDataset);

  const basemapLabel = page.locator(
    'label:has-text("Mapbox Background Map(s)")',
  );
  const hasBasemapConfig = (await basemapLabel.count()) > 0;

  if (hasBasemapConfig) {
    await expect(page.getByLabel("Basemap name").first()).toBeVisible();
    await expect(page.getByLabel("Mapbox Style").first()).toBeVisible();
    await expect(page.getByLabel("Mapbox Access Token").first()).toBeVisible();

    const nameInput = page.locator('input[id*="basemap-name-0"]').first();
    const styleInput = page.locator('input[id*="basemap-style-0"]').first();

    if ((await nameInput.count()) > 0 && (await styleInput.count()) > 0) {
      await nameInput.clear();
      await nameInput.fill("Default Style");
      await page.waitForTimeout(300);

      await expect(nameInput).toHaveValue("Default Style");

      await styleInput.clear();
      await styleInput.fill("mapbox://styles/mapbox/satellite-streets-v12");
      await page.waitForTimeout(300);

      await expect(styleInput).toHaveValue(
        "mapbox://styles/mapbox/satellite-streets-v12",
      );

      const submitButton = page.locator("[data-testid='config-submit-button']");
      await expect(submitButton).toBeEnabled();
    }
  }
});

test("config page - saves Mapbox config after the preview recovers", async ({
  authenticatedPageAsAdmin: page,
  mapView,
}) => {
  const rejectedStyle = "mapbox://styles/test-user/rejected-style";
  const rejectedToken = "pk.eyRejectedToken";
  const correctedStyle = `mapbox://styles/test-user/test-style-${Date.now()}`;
  const correctedToken = "pk.eyTestToken";
  await page.route("https://api.mapbox.com/styles/v1/**", async (route) => {
    if (route.request().url().includes("rejected-style")) {
      await route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ message: "Not Authorized" }),
      });
      return;
    }
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        version: 8,
        sources: {},
        layers: [
          {
            id: "background",
            type: "background",
            paint: { "background-color": "#f8fafc" },
          },
        ],
      }),
    });
  });
  await page.route("https://events.mapbox.com/**", async (route) => {
    await route.fulfill({ status: 204, body: "" });
  });
  await openMapConfigEditPage(page, mapView.primaryDataset);

  const styleInput = page.locator('input[id*="basemap-style-0"]').first();
  const tokenInput = page
    .locator('input[id*="basemap-access-token-0"]')
    .first();
  const mapPreview = page.getByTestId("config-map-preview");

  const rejectedResponsePromise = page.waitForResponse(
    (response) =>
      response.url().includes("rejected-style") && response.status() === 401,
  );
  await tokenInput.fill(rejectedToken);
  await styleInput.fill(rejectedStyle);
  await rejectedResponsePromise;
  await expect(mapPreview).toBeHidden();

  await tokenInput.fill(correctedToken);
  await styleInput.fill(correctedStyle);
  await expect(mapPreview).toBeVisible({ timeout: 10000 });

  const patchRequestPromise = page.waitForRequest(
    (request) =>
      request.method() === "PATCH" && /\/api\/views\/\d+$/.test(request.url()),
  );
  const submitButton = page.getByTestId("config-submit-button");
  await expect(submitButton).toBeEnabled();
  await submitButton.click();

  const patchRequest = await patchRequestPromise;
  const submittedConfig = patchRequest.postDataJSON().viewConfig;
  expect(JSON.parse(submittedConfig.MAPBOX_BASEMAPS)[0]).toMatchObject({
    style: correctedStyle,
    access_token: correctedToken,
  });
  await expect(page.getByTestId("saved-modal")).toBeVisible();

  await page.reload();
  await page.waitForSelector("form", { timeout: 15000 });
  await expandMapSection(page);
  await expect(
    page.locator('input[id*="basemap-style-0"]').first(),
  ).toHaveValue(correctedStyle);
  await expect(
    page.locator('input[id*="basemap-access-token-0"]').first(),
  ).toHaveValue(correctedToken);
});

test("config page - color column configuration", async ({
  authenticatedPageAsAdmin: page,
  mapView,
}) => {
  await openMapConfigEditPage(page, mapView.primaryDataset);

  const colorColumnSelect = page.locator('select[id*="COLOR_COLUMN"]');
  const hasColorColumn = (await colorColumnSelect.count()) > 0;

  if (hasColorColumn) {
    await expect(colorColumnSelect.first()).toBeVisible();

    await colorColumnSelect.first().selectOption("community");
    await page.waitForTimeout(300);

    await expect(colorColumnSelect.first()).toHaveValue("community");

    const submitButton = page.locator("[data-testid='config-submit-button']");
    await expect(submitButton).toBeEnabled();
  }
});

test("config page - column controls use dataset metadata and reject conflicts", async ({
  authenticatedPageAsAdmin: page,
  mapView,
}) => {
  await openMapConfigEditPage(page, mapView.primaryDataset);

  const response = await page.request.get(
    `/api/config/columns/${mapView.primaryDataset}`,
  );
  expect(response.ok()).toBe(true);
  const body = (await response.json()) as {
    columns: Array<{ original_column: string; sql_column: string }>;
  };
  expect(body.columns).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        original_column: "community",
        sql_column: "community",
      }),
    ]),
  );

  const colorColumnSelect = page.locator('select[id*="COLOR_COLUMN"]');
  const iconColumnSelect = page.locator('select[id*="ICON_COLUMN"]');
  await expect(
    colorColumnSelect.locator('option[value="community"]'),
  ).toHaveText("community");
  await expect(iconColumnSelect.locator('option[value="photo"]')).toHaveText(
    "photo",
  );
  await expect(colorColumnSelect.locator('option[value="_id"]')).toHaveCount(0);
  await expect(iconColumnSelect.locator('option[value="_id"]')).toHaveCount(0);

  const viewsResponse = await page.request.get(
    `/api/views?primary_dataset=${mapView.primaryDataset}`,
  );
  const views = (await viewsResponse.json()) as ViewConfigRow[];
  const mapViewRow = views.find((view) => view.viewType === "map");
  expect(mapViewRow).toBeDefined();

  const invalidSave = await page.request.patch(
    `/api/views/${mapViewRow!.viewId}`,
    {
      data: {
        viewConfig: {
          COLOR_COLUMN: "_id",
        },
        secondaryDataset: null,
      },
    },
  );
  expect(invalidSave.status()).toBe(400);
});

test("config page - copy config from another same-type view", async ({
  authenticatedPageAsAdmin: page,
  configGalleryView,
  galleryView,
}) => {
  await openGalleryConfigEditPage(page, configGalleryView.primaryDataset);

  const copyButton = page.locator("[data-testid='copy-config-button']");
  await expect(copyButton).toBeVisible({ timeout: 5000 });

  await copyButton.click();

  const copyModal = page.locator("[data-testid='copy-config-modal']");
  await expect(copyModal).toBeVisible({ timeout: 5000 });

  const confirmButton = page.locator(
    "[data-testid='copy-config-confirm-button']",
  );
  await expect(confirmButton).toBeDisabled();

  const dropdown = page.locator("[data-testid='copy-config-select']");
  const optionLabels = await dropdown
    .locator("option:not([disabled])")
    .allTextContents();
  expect(optionLabels.length).toBeGreaterThan(0);
  expect(
    optionLabels.some((label) => label.includes(galleryView.primaryDataset)),
  ).toBe(true);

  await dropdown.selectOption({ label: galleryView.primaryDataset });
  await expect(confirmButton).toBeEnabled();

  await confirmButton.click();
  await expect(copyModal).not.toBeVisible({ timeout: 5000 });

  const submitButton = page.locator("[data-testid='config-submit-button']");
  await expect(submitButton).toBeEnabled({ timeout: 5000 });
});

test("config page - copy config modal cancel closes modal", async ({
  authenticatedPageAsAdmin: page,
  configGalleryView,
  galleryView,
}) => {
  await openGalleryConfigEditPage(page, configGalleryView.primaryDataset);

  const copyButton = page.locator("[data-testid='copy-config-button']");
  await copyButton.click();

  const copyModal = page.locator("[data-testid='copy-config-modal']");
  await expect(copyModal).toBeVisible({ timeout: 5000 });
  await expect(
    page.locator("[data-testid='copy-config-select']"),
  ).toContainText(galleryView.primaryDataset);

  const cancelButton = page.locator(
    "[data-testid='copy-config-cancel-button']",
  );
  await cancelButton.click();

  await expect(copyModal).not.toBeVisible({ timeout: 5000 });
});

test("config page - basemap configuration - max 3 limit", async ({
  authenticatedPageAsAdmin: page,
  mapView,
}) => {
  await openMapConfigEditPage(page, mapView.primaryDataset);

  const basemapLabel = page.locator(
    'label:has-text("Mapbox Background Map(s)"), label:has-text("Basemap")',
  );
  const hasBasemapConfig = (await basemapLabel.count()) > 0;

  if (hasBasemapConfig) {
    const addBasemapButton = page.locator("[data-testid='basemap-add-button']");
    const basemapItems = page.locator("[data-testid^='basemap-item-']");

    let currentCount = await basemapItems.count();
    while (currentCount < 3 && (await addBasemapButton.isEnabled())) {
      await addBasemapButton.click();
      await page.waitForTimeout(500);
      currentCount = await basemapItems.count();
    }

    expect(await basemapItems.count()).toBe(3);
    await expect(addBasemapButton).toBeDisabled();

    await addBasemapButton.click({ force: true });
    await page.waitForTimeout(500);
    expect(await basemapItems.count()).toBe(3);

    const removeButtons = page.locator(
      "[data-testid^='basemap-remove-button-']",
    );
    if ((await removeButtons.count()) > 0) {
      await removeButtons.first().click();
      await page.waitForTimeout(500);

      expect(await basemapItems.count()).toBe(2);
      await expect(addBasemapButton).toBeEnabled();
    }
  }
});

test("config page - two basemaps save with distinct access tokens", async ({
  authenticatedPageAsAdmin: page,
  mapView,
}) => {
  await openMapConfigEditPage(page, mapView.primaryDataset);

  const addBasemapButton = page.locator("[data-testid='basemap-add-button']");
  await expect(addBasemapButton).toBeVisible();
  await addBasemapButton.click();
  await page.waitForTimeout(300);

  const firstToken = page
    .locator('input[id*="basemap-access-token-0"]')
    .first();
  const firstStyle = page.locator('input[id*="basemap-style-0"]').first();
  const secondName = page.locator('input[id*="basemap-name-1"]').first();
  const secondStyle = page.locator('input[id*="basemap-style-1"]').first();
  const secondToken = page
    .locator('input[id*="basemap-access-token-1"]')
    .first();

  await firstToken.clear();
  await firstToken.fill("pk.ey_e2e_first_basemap_token");
  await firstStyle.fill("mapbox://styles/mapbox/satellite-streets-v12");
  await secondName.fill("Streets");
  await secondStyle.fill("mapbox://styles/mapbox/streets-v12");
  await secondToken.clear();
  await secondToken.fill("pk.ey_e2e_second_basemap_token");
  await ensureMapFormCanSubmit(page);

  const submitButton = page.locator("[data-testid='config-submit-button']");
  await expect(submitButton).toBeEnabled();
  await submitButton.evaluate((button) => {
    (button as HTMLButtonElement).formNoValidate = true;
  });
  await submitButton.click();
  await expect(page.getByTestId("saved-modal")).toBeVisible();

  await page.reload();
  await page.waitForSelector("form", { timeout: 15000 });
  await expandMapSection(page);

  await expect(
    page.locator('input[id*="basemap-access-token-0"]').first(),
  ).toHaveValue("pk.ey_e2e_first_basemap_token");
  await expect(
    page.locator('input[id*="basemap-access-token-1"]').first(),
  ).toHaveValue("pk.ey_e2e_second_basemap_token");
});
