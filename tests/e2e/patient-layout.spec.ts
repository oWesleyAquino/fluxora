import { test, expect } from "@playwright/test";

const viewports = [{ width: 1920, height: 1080 }, { width: 1440, height: 900 }, { width: 1280, height: 800 }, { width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 375, height: 812 }];
for (const viewport of viewports) for (const theme of ["light", "dark"]) {
  test(`pacientes layout ${viewport.width} ${theme}`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await page.addInitScript((theme) => localStorage.setItem("theme", theme), theme);
    await page.goto("/workspace/recepcao/pacientes");
    await expect(page.locator("tbody tr")).toHaveCount(6);
    const metrics = await page.evaluate(() => {
      const rect = (element: Element) => { const value = element.getBoundingClientRect(); return { x: value.x, y: value.y, width: value.width, height: value.height, right: value.right, bottom: value.bottom }; };
      const root = document.querySelector("[data-patient-filters]")!;
      const table = document.querySelector(".patient-table")!;
      return { pageWidth: document.documentElement.scrollWidth, viewport: innerWidth,
        filters: { ...rect(root), display: getComputedStyle(root).display, gap: getComputedStyle(root).gap, columns: getComputedStyle(root).gridTemplateColumns },
        cells: [...table.querySelectorAll("tbody tr:first-child td")].map((element) => ({ ...rect(element), text: element.textContent, padding: getComputedStyle(element).padding, lineHeight: getComputedStyle(element).lineHeight })),
      };
    });
    await info.attach("layout-metrics", { body: JSON.stringify(metrics, null, 2), contentType: "application/json" });
    expect(metrics.pageWidth).toBeLessThanOrEqual(metrics.viewport);
    const positions = metrics.cells;
    if (viewport.width > 640) {
      for (let index = 1; index < positions.length; index++) expect(positions[index].x).toBeGreaterThanOrEqual(positions[index - 1].right - 1);
      expect(positions[0].width).toBeGreaterThanOrEqual(150);
      expect(positions[1].width).toBeGreaterThanOrEqual(200);
    } else {
      for (let index = 1; index < positions.length; index++) expect(positions[index].y).toBeGreaterThanOrEqual(positions[index - 1].bottom - 1);
    }
    const overlap = await page.locator("[data-patient-filters]").evaluate((root) => {
      const controls = [...root.querySelectorAll("label")].map((label) => label.getBoundingClientRect());
      return controls.some((rect, index) => controls.some((other, j) => j !== index && Math.min(rect.right, other.right) > Math.max(rect.left, other.left) + 1 && Math.min(rect.bottom, other.bottom) > Math.max(rect.top, other.top) + 1));
    });
    expect(overlap).toBe(false);
    await page.screenshot({ path: `test-results/patient-layout-${viewport.width}-${theme}.png`, fullPage: true, animations: "disabled" });
    if (viewport.width <= 640) await page.locator(".patient-table tbody tr").first().screenshot({ path: `test-results/patient-card-${viewport.width}-${theme}.png`, animations: "disabled" });
    await page.getByRole("link", { name: "Abrir ficha de Ana Martins", exact: true }).focus();
    await expect(page.getByRole("link", { name: "Abrir ficha de Ana Martins", exact: true })).toBeFocused();
  });
}
