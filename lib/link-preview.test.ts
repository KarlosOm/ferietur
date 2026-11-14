import { test } from "node:test";
import assert from "node:assert/strict";
import { isPrivateAddress, parsePreview } from "./link-preview.ts";

test("parsePreview leser Open Graph-tittel og -bilde", () => {
  const html = `<html><head><title>Reserve</title>
    <meta property="og:title" content="Villa Limone &amp; hage – 10 gjester" />
    <meta content="/bilder/villa.jpg" property="og:image"></head></html>`;
  assert.deepEqual(parsePreview(html, "https://eksempel.no/annonse/1"), {
    title: "Villa Limone & hage – 10 gjester",
    image: "https://eksempel.no/bilder/villa.jpg",
  });
});

test("parsePreview faller tilbake på <title> og twitter:image", () => {
  const html = `<title>  Casa
     Bella </title><meta name='twitter:image' content='https://cdn.eksempel.no/a.png'>`;
  assert.deepEqual(parsePreview(html, "https://eksempel.no/"), { title: "Casa Bella", image: "https://cdn.eksempel.no/a.png" });
});

test("parsePreview avviser bilder som ikke er http(s) og tåler tom side", () => {
  assert.equal(parsePreview(`<meta property="og:image" content="javascript:alert(1)">`, "https://eksempel.no/").image, null);
  assert.deepEqual(parsePreview("", "https://eksempel.no/"), { title: null, image: null });
});

test("isPrivateAddress stopper interne adresser", () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "192.168.1.1", "172.16.0.1", "169.254.169.254", "0.0.0.0", "100.64.0.1", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "ikke-ip"])
    assert.equal(isPrivateAddress(ip), true, ip);
  for (const ip of ["8.8.8.8", "93.184.216.34", "172.32.0.1", "2606:4700::1111"]) assert.equal(isPrivateAddress(ip), false, ip);
});
