import { isMobile } from "pixi.js-legacy";

function detectMobile() {
    return isMobile.android.device || isMobile.apple.device || isIpad();
}

function isIpad() {
    const ua = navigator.userAgent.toLowerCase();
    return ua.includes("ipad") || (ua.includes("macintosh") && "ontouchend" in document);
}

function detectiOS() {
    return isMobile.apple.phone || isMobile.apple.ipod;
}

function detectAndroid() {
    return isMobile.android.device;
}

function detectiPhoneX() {
    return (
        detectiOS()
        && ((screen.width == 375 && screen.height == 812)
            || (screen.height == 375 && screen.width == 812)
            || (screen.width == 414 && screen.height == 896)
            || (screen.height == 414 && screen.width == 896))
    );
}

function detectSteamDeck() {
    const ua = navigator.userAgent;
    if (/Steam Deck/i.test(ua) || /Valve Steam Client/i.test(ua)) {
        return true;
    }
    const w = Math.max(screen.width, screen.height);
    const h = Math.min(screen.width, screen.height);
    const linux = /Linux/i.test(ua) && !/Android/i.test(ua);
    return linux && w === 1280 && h === 800;
}

function getOs() {
    if (detectSteamDeck()) return "steamdeck";
    if (detectiOS()) return "ios";
    if (detectAndroid()) return "android";
    return "pc";
}

class Device {
    readonly UiLayout = {
        Lg: 0,
        Sm: 1,
    };

    readonly os = getOs();
    readonly model = detectiPhoneX() ? "iphonex" : "unknown";

    readonly mobile = detectMobile();
    readonly tablet = isMobile.tablet || isIpad();
    readonly steamDeck = detectSteamDeck();
    readonly touch = this.mobile || this.tablet;

    uiLayout = this.mobile || this.steamDeck ? this.UiLayout.Sm : this.UiLayout.Lg;
    pixelRatio = window.devicePixelRatio;
    isLandscape = true;

    screenWidth = 0;
    screenHeight = 0;

    constructor() {
        this.onResize();
    }

    onResize() {
        this.screenWidth = window.innerWidth;
        this.screenHeight = window.innerHeight;

        this.isLandscape = window.innerWidth > window.innerHeight;

        const layoutDim = this.isLandscape ? this.screenWidth : this.screenHeight;
        this.uiLayout = this.mobile || this.steamDeck || layoutDim <= 850
                || (layoutDim <= 900 && this.pixelRatio >= 3)
            ? this.UiLayout.Sm
            : this.UiLayout.Lg;
    }
}

export const device = new Device();
