import { beforeEach, expect, it, vi } from "vitest";

vi.mock("../home/Home.tsx", () => ({ default: () => null, enter: undefined }));
vi.mock("../start/page.ts", () => ({ default: () => null, enter: undefined }));
vi.mock("../pay/page.ts", () => ({ default: () => null, enter: undefined }));

/** The request is in the part of the address that a browser keeps to itself. */
const PAYMENT = "/pay#pay=%7B%22amount%22%3A%225%22%7D";
const SECTION = "agency-numbers";

let address: URL;
let goBack: () => void;
let places: string[];
/** The first page is drawn only after its address is known. Before that it has no parts. */
let isDrawn: boolean;
/** What a visitor does with the page, and the moment when the letters have come. */
let does: (sign: string) => void;
let lettersCome: () => void;
let navigation: typeof import("./navigation.ts");

/** A small browser: an address, a way back, and a window that remembers where it was moved to. */
beforeEach(async () => {
  places = [];
  isDrawn = false;
  const before: string[] = [];
  vi.resetModules();
  vi.stubGlobal("history", {
    pushState: (_: unknown, __: string, next: string) => {
      before.push(address.href);
      address = new URL(next, address);
    },
  });
  vi.stubGlobal("location", {
    get pathname() {
      return address.pathname;
    },
    get href() {
      return address.href;
    },
    get hash() {
      return address.hash;
    },
  });
  const listeners: [sign: string, listener: () => void][] = [];
  does = (sign) => listeners.filter(([name]) => name === sign).forEach(([, listen]) => listen());
  vi.stubGlobal("addEventListener", (sign: string, listener: () => void) => {
    listeners.push([sign, listener]);
  });
  goBack = () => {
    address = new URL(before.pop()!);
    does("popstate");
  };
  vi.stubGlobal("scrollTo", () => places.push("top"));
  const getElementById = (id: string) =>
    isDrawn && id === SECTION ? { scrollIntoView: () => places.push(id) } : null;
  const fonts = { ready: new Promise<void>((resolve) => (lettersCome = resolve)) };
  vi.stubGlobal("document", { getElementById, fonts, title: "", documentElement: { dataset: {} } });
  navigation = await import("./navigation.ts");
});

async function open(first: string) {
  address = new URL(first, "https://arrivalpay.vercel.app");
  await navigation.openFirstPage();
  isDrawn = true;
  navigation.openPart();
}

it("opens the first page at its top", async () => {
  await open("/");
  expect(navigation.shownPage().page).toBe("home");
  expect(places.at(-1)).toBe("top");
});

it("goes straight to the part that the address names", async () => {
  await open(`/#${SECTION}`);
  expect(navigation.shownPage().page).toBe("home");
  expect(places.at(-1)).toBe(SECTION);
});

it.each(["/#nothing", "/#", "/#%E0%A4%A", "/#a b"])(
  "opens the first page at its top for %s",
  async (first) => {
    await open(first);
    expect(navigation.shownPage().page).toBe("home");
    expect(places.at(-1)).toBe("top");
  },
);

it.each([PAYMENT, `/pay#${SECTION}`])("looks for no part on the page of %s", async (link) => {
  await open(link);
  expect(navigation.shownPage()).toMatchObject({ page: "pay", address: address.href });
  expect(places).toEqual(["top"]);
});

it("goes back to the page before", async () => {
  await open("/");
  await navigation.navigate("/start");
  expect(navigation.shownPage().page).toBe("start");
  goBack();
  await vi.waitFor(() => expect(navigation.shownPage().page).toBe("home"));
  expect(places.at(-1)).toBe("top");
});

it("goes back to the part that the address before names", async () => {
  await open(`/#${SECTION}`);
  await navigation.navigate("/start");
  expect(places.at(-1)).toBe("top");
  goBack();
  await vi.waitFor(() => expect(places.at(-1)).toBe(SECTION));
});

it("goes to its part again when the letters have come, because they move the page", async () => {
  await open(`/#${SECTION}`);
  places = [];
  lettersCome();
  await vi.waitFor(() => expect(places).toEqual([SECTION]));
});

it.each(["wheel", "touchstart", "keydown"])(
  "does not pull back a visitor who has moved on (%s)",
  async (sign) => {
    await open(`/#${SECTION}`);
    places = [];
    does(sign);
    lettersCome();
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(places).toEqual([]);
  },
);
