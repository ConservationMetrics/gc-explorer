import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import { onMounted, ref, watch } from "vue";

import MapLegend from "@/components/shared/map/MapLegend.vue";
import type { MapLegendItem } from "@/types";

Object.assign(globalThis, {
  onMounted,
  ref,
  watch,
});

const mapLegendContent: MapLegendItem[] = [
  {
    id: "recent-alerts",
    name: "Most recent alerts",
    type: "circle",
    color: "#ef4444",
  },
];

describe("MapLegend", () => {
  it("opens and closes with the same trigger", async () => {
    const wrapper = mount(MapLegend, {
      props: { mapLegendContent },
      global: {
        mocks: {
          $t: (key: string) => key,
        },
      },
    });

    const toggle = wrapper.get('[data-testid="map-legend-toggle"]');
    expect(toggle.find("svg").exists()).toBe(true);
    expect(toggle.attributes("aria-expanded")).toBe("false");
    await toggle.trigger("click");
    expect(toggle.attributes("aria-expanded")).toBe("true");
    expect(wrapper.find('[data-testid="map-legend-checkbox"]').exists()).toBe(
      true,
    );

    await toggle.trigger("click");
    expect(toggle.attributes("aria-expanded")).toBe("false");
    expect(wrapper.find('[data-testid="map-legend-checkbox"]').exists()).toBe(
      false,
    );
    wrapper.unmount();
  });

  it("translates the retroactive alerts entry and marks it as clustered", async () => {
    const wrapper = mount(MapLegend, {
      props: {
        mapLegendContent: [
          {
            id: "retroactive-alerts",
            name: "Retroactive alerts",
            type: "circle",
            color: "#D946EF",
            visible: true,
          },
        ],
      },
      global: { mocks: { $t: (key: string) => key } },
    });
    await wrapper.get('[data-testid="map-legend-toggle"]').trigger("click");

    const label = wrapper.get('label[for="retroactive-alerts"]');
    expect(label.text()).toContain("retroactiveAlerts");
    expect(label.find(".hash-mark").exists()).toBe(true);
    wrapper.unmount();
  });
});
