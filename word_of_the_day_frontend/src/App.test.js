import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders Word of the Day header", () => {
  render(<App />);
  expect(screen.getByText(/Word of the Day/i)).toBeInTheDocument();
});
