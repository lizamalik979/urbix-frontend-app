const highlights = [
  "Pay by UPI, cards or netbanking",
  "Urnova water delivery — check your pincode",
];

export function AnnouncementBar() {
  return (
    <div className="bg-brown text-[13px] leading-[19.5px] font-medium text-ivory">
      <div className="page-container flex h-10 items-center justify-center gap-7 md:justify-between">
        <p>Free delivery on orders above ₹499</p>
        <ul className="hidden items-center gap-7 lg:flex">
          {highlights.map((item) => (
            <li key={item} className="flex items-center gap-2">
              <span aria-hidden className="size-1 rounded-[2px] bg-amber" />
              {item}
            </li>
          ))}
        </ul>
        <p className="hidden whitespace-pre md:block">
          <a href="#" className="hover:underline">
            Track order
          </a>
          {"  ·  "}
          <a href="#" className="hover:underline">
            Help
          </a>
        </p>
      </div>
    </div>
  );
}
