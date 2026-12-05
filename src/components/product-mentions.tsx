import type { ReactNode } from "react";
import { Fragment } from "react";

type ProductMention = {
  href?: string;
  icon: string;
  label: string;
  product:
    | "invokeable"
    | "hush"
    | "doorman"
    | "gntai"
    | "pingless"
    | "pennyone"
    | "archistella";
};

type ProductMentionsProps = {
  items: ProductMention[];
  leading?: ReactNode;
  separator?: string | string[];
  trailing?: ReactNode;
};

function InvokeableIcon() {
  return (
    <svg
      aria-hidden="true"
      className="product-mention-icon"
      fill="none"
      viewBox="0 0 200 200"
    >
      <path d="M200.00 100.00L199.99 118.54L199.95 125.40L199.88 130.54L199.78 134.79L199.66 138.49L199.51 141.80L199.33 144.80L199.12 147.58L198.89 150.15L198.63 152.57L198.34 154.84L198.02 156.99L197.67 159.04L197.30 160.98L196.90 162.84L196.47 164.62L196.00 166.33L195.52 167.96L195.00 169.53L194.45 171.05L193.87 172.50L193.26 173.90L192.62 175.25L191.95 176.55L191.25 177.81L190.52 179.02L189.75 180.19L188.96 181.31L188.12 182.40L187.26 183.45L186.36 184.45L185.42 185.42L184.45 186.36L183.45 187.26L182.40 188.12L181.31 188.96L180.19 189.75L179.02 190.52L177.81 191.25L176.55 191.95L175.25 192.62L173.90 193.26L172.50 193.87L171.05 194.45L169.53 195.00L167.96 195.52L166.33 196.00L164.62 196.47L162.84 196.90L160.98 197.30L159.04 197.67L156.99 198.02L154.84 198.34L152.57 198.63L150.15 198.89L147.58 199.12L144.80 199.33L141.80 199.51L138.49 199.66L134.79 199.78L130.54 199.88L125.40 199.95L118.54 199.99L100.00 200.00L81.46 199.99L74.60 199.95L69.46 199.88L65.21 199.78L61.51 199.66L58.20 199.51L55.20 199.33L52.42 199.12L49.85 198.89L47.43 198.63L45.16 198.34L43.01 198.02L40.96 197.67L39.02 197.30L37.16 196.90L35.38 196.47L33.67 196.00L32.04 195.52L30.47 195.00L28.95 194.45L27.50 193.87L26.10 193.26L24.75 192.62L23.45 191.95L22.19 191.25L20.98 190.52L19.81 189.75L18.69 188.96L17.60 188.12L16.55 187.26L15.55 186.36L14.58 185.42L13.64 184.45L12.74 183.45L11.88 182.40L11.04 181.31L10.25 180.19L9.48 179.02L8.75 177.81L8.05 176.55L7.38 175.25L6.74 173.90L6.13 172.50L5.55 171.05L5.00 169.53L4.48 167.96L4.00 166.33L3.53 164.62L3.10 162.84L2.70 160.98L2.33 159.04L1.98 156.99L1.66 154.84L1.37 152.57L1.11 150.15L0.88 147.58L0.67 144.80L0.49 141.80L0.34 138.49L0.22 134.79L0.12 130.54L0.05 125.40L0.01 118.54L0.00 100.00L0.01 81.46L0.05 74.60L0.12 69.46L0.22 65.21L0.34 61.51L0.49 58.20L0.67 55.20L0.88 52.42L1.11 49.85L1.37 47.43L1.66 45.16L1.98 43.01L2.33 40.96L2.70 39.02L3.10 37.16L3.53 35.38L4.00 33.67L4.48 32.04L5.00 30.47L5.55 28.95L6.13 27.50L6.74 26.10L7.38 24.75L8.05 23.45L8.75 22.19L9.48 20.98L10.25 19.81L11.04 18.69L11.88 17.60L12.74 16.55L13.64 15.55L14.58 14.58L15.55 13.64L16.55 12.74L17.60 11.88L18.69 11.04L19.81 10.25L20.98 9.48L22.19 8.75L23.45 8.05L24.75 7.38L26.10 6.74L27.50 6.13L28.95 5.55L30.47 5.00L32.04 4.48L33.67 4.00L35.38 3.53L37.16 3.10L39.02 2.70L40.96 2.33L43.01 1.98L45.16 1.66L47.43 1.37L49.85 1.11L52.42 0.88L55.20 0.67L58.20 0.49L61.51 0.34L65.21 0.22L69.46 0.12L74.60 0.05L81.46 0.01L100.00 0.00L118.54 0.01L125.40 0.05L130.54 0.12L134.79 0.22L138.49 0.34L141.80 0.49L144.80 0.67L147.58 0.88L150.15 1.11L152.57 1.37L154.84 1.66L156.99 1.98L159.04 2.33L160.98 2.70L162.84 3.10L164.62 3.53L166.33 4.00L167.96 4.48L169.53 5.00L171.05 5.55L172.50 6.13L173.90 6.74L175.25 7.38L176.55 8.05L177.81 8.75L179.02 9.48L180.19 10.25L181.31 11.04L182.40 11.88L183.45 12.74L184.45 13.64L185.42 14.58L186.36 15.55L187.26 16.55L188.12 17.60L188.96 18.69L189.75 19.81L190.52 20.98L191.25 22.19L191.95 23.45L192.62 24.75L193.26 26.10L193.87 27.50L194.45 28.95L195.00 30.47L195.52 32.04L196.00 33.67L196.47 35.38L196.90 37.16L197.30 39.02L197.67 40.96L198.02 43.01L198.34 45.16L198.63 47.43L198.89 49.85L199.12 52.42L199.33 55.20L199.51 58.20L199.66 61.51L199.78 65.21L199.88 69.46L199.95 74.60L199.99 81.46Z" fill="var(--foreground)" />
      <rect fill="var(--background)" height="54" rx="27" width="146" x="27" y="67" />
      <circle cx="78" cy="94" fill="var(--foreground)" r="11.5" />
      <circle cx="122" cy="94" fill="var(--foreground)" r="11.5" />
    </svg>
  );
}

// Each product shows as its icon in the sentence; the name appears as a small
// tooltip on hover or keyboard focus, and the icon links out when there is a URL.
export function ProductMentions({
  items,
  leading,
  separator = " ",
  trailing,
}: ProductMentionsProps) {
  function separatorText(index: number) {
    return Array.isArray(separator) ? (separator[index] ?? " ") : separator;
  }

  return (
    <span className="product-mentions">
      {leading}
      {items.map((item, index) => {
        const content = (
          <>
            {item.product === "invokeable" ? (
              <InvokeableIcon />
            ) : (
              <img
                alt=""
                aria-hidden="true"
                className="product-mention-icon"
                decoding="async"
                draggable={false}
                height={28}
                src={item.icon}
                width={28}
              />
            )}
            <span className="product-mention-name" aria-hidden="true">
              {item.label}
            </span>
          </>
        );

        return (
          <Fragment key={item.product}>
            {item.href ? (
              <a
                aria-label={item.label}
                className="product-mention-trigger"
                data-cuelume-hover="release"
                data-product={item.product}
                href={item.href}
                rel="noreferrer"
                target="_blank"
              >
                {content}
              </a>
            ) : (
              <span
                aria-label={item.label}
                className="product-mention-trigger"
                data-cuelume-hover="release"
                data-product={item.product}
                role="img"
                tabIndex={0}
              >
                {content}
              </span>
            )}
            {index < items.length - 1 ? separatorText(index) : null}
          </Fragment>
        );
      })}
      {trailing}
    </span>
  );
}
