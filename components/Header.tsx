import BurgerMenu from "./BurgerMenu";
import BrandBanner from "./BrandBanner";

/** The height in px the banner artwork is drawn for. The band itself is
    sized by .ck-header in theme.css, which matches this and goes slimmer
    (with the artwork scaled to suit) in short windows. */
const HEADER_H = 80;

type HeaderProps = {
  /** The loaded report's game, for the banner's lit sigils. */
  game:                 "wow" | "ffxiv" | null;
  onConnectWCL:         () => void;
  onConnectFFL:         () => void;
  onAddReviewToStatic:  () => void;
  onBatchImport:        () => void;
  onManageStatics:      () => void;
  onLogin:              () => void;
  onLogout:             () => void;
  onAccount:            () => void;
  currentUser:          { username: string; role: string } | null;
  hasActiveSession:     boolean;
};

export default function Header({
  game,
  onConnectWCL,
  onConnectFFL,
  onAddReviewToStatic,
  onBatchImport,
  onManageStatics,
  onLogin,
  onLogout,
  onAccount,
  currentUser,
  hasActiveSession,
}: HeaderProps) {
  return (
    <header
      className="ck-header"
      style={{
        display:        "flex",
        alignItems:     "center",
        justifyContent: "space-between",
        flexShrink:     0,
        padding:        "0 20px",
        background:     "#06070a",
        overflow:       "visible",   // was "hidden" — must be visible so the burger dropdown can escape
        position:       "relative",  // establishes stacking context above the grid below
        zIndex:         100,
      }}
    >
      {/* The heraldic band is the header's background: it spans edge to edge
          behind the controls rather than sitting as a boxed-in centre panel.
          See BrandBanner.tsx for the 1b/2a design. */}
      <div style={{ position: "absolute", inset: 0, zIndex: 0 }}>
        <BrandBanner height={HEADER_H} game={game} />
      </div>

      <div style={{ position: "relative", zIndex: 1 }}>
        <BurgerMenu
          onConnectWCL={onConnectWCL}
          onConnectFFL={onConnectFFL}
          onAddReviewToStatic={onAddReviewToStatic}
          onBatchImport={onBatchImport}
          onManageStatics={onManageStatics}
          onLogin={onLogin}
          onLogout={onLogout}
          onAccount={onAccount}
          currentUser={currentUser}
          hasActiveSession={hasActiveSession}
        />
      </div>

      {/* Add VOD lives in the VODs panel header (VODSidebar). */}
    </header>
  );
}
