import assert from "node:assert/strict";
import { DEFAULT_LENS, getLens, getLensFromPath, LENSES } from "./lenses.ts";

Deno.test("getLens cai na lente padrão para id ausente ou inválido", () => {
  assert.equal(getLens().id, DEFAULT_LENS);
  assert.equal(getLens("inexistente").id, DEFAULT_LENS);
  assert.equal(getLens("dev").id, "dev");
});

Deno.test("getLensFromPath extrai a lente do primeiro segmento", () => {
  assert.equal(getLensFromPath("/dev/projetos").id, "dev");
  assert.equal(getLensFromPath("/automacao/").id, "automacao");
  assert.equal(getLensFromPath("/blog/post").id, DEFAULT_LENS);
  assert.equal(getLensFromPath("/").id, DEFAULT_LENS);
});

Deno.test("cada lente deriva seus próprios hrefs e CTA", () => {
  for (const lens of Object.values(LENSES)) {
    assert.equal(lens.homeHref, `/${lens.id}`);
    assert.equal(lens.projectsHref, `/${lens.id}/projetos`);
    assert.equal(lens.painel.ctaHref, lens.projectsHref);

    const catalogCard = lens.cards.find((card) =>
      card.href === lens.projectsHref
    );
    assert.ok(catalogCard, `lente ${lens.id} sem card de catálogo`);
    assert.ok(lens.cards.some((card) => card.href === "/blog"));
  }
});
