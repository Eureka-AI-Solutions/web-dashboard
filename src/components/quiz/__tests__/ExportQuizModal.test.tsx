import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ExportQuizModal } from "../ExportQuizModal";

const { downloadQuizPdf, emailQuizPdf, msgError, msgSuccess } = vi.hoisted(() => ({
  downloadQuizPdf: vi.fn(),
  emailQuizPdf: vi.fn(),
  msgError: vi.fn(),
  msgSuccess: vi.fn(),
}));

vi.mock("../../../api/quizzes.ts", () => ({ downloadQuizPdf, emailQuizPdf }));

vi.mock("antd", async (importOriginal) => {
  const actual = await importOriginal<typeof import("antd")>();
  return {
    ...actual,
    message: { ...actual.message, error: msgError, success: msgSuccess },
  };
});

beforeEach(() => {
  downloadQuizPdf.mockReset();
  emailQuizPdf.mockReset();
  msgError.mockReset();
  msgSuccess.mockReset();
});

const openModal = () =>
  render(<ExportQuizModal open quizId="q1" onClose={vi.fn()} />);

describe("ExportQuizModal", () => {
  it("downloads the selected variant", async () => {
    downloadQuizPdf.mockResolvedValue(undefined);
    openModal();

    await userEvent.click(screen.getByRole("radio", { name: /answer key/i }));
    await userEvent.click(
      screen.getByRole("button", { name: /^download$/i }),
    );

    expect(downloadQuizPdf).toHaveBeenCalledWith("q1", "key");
  });

  it("shows an error toast when the download fails", async () => {
    downloadQuizPdf.mockRejectedValue(new Error("quiz is not ready"));
    openModal();

    await userEvent.click(
      screen.getByRole("button", { name: /^download$/i }),
    );

    expect(msgError).toHaveBeenCalledWith("quiz is not ready");
  });

  it("emails the quiz with recipients and variant, empty list allowed", async () => {
    emailQuizPdf.mockResolvedValue({ sent: 1 });
    openModal();

    await userEvent.click(screen.getByRole("radio", { name: /both/i }));
    await userEvent.click(screen.getByText("Email"));
    await userEvent.click(screen.getByRole("button", { name: /^send$/i }));

    expect(emailQuizPdf).toHaveBeenCalledWith("q1", {
      variant: "both",
      recipients: [],
      message: undefined,
    });
    expect(msgSuccess).toHaveBeenCalledWith("Sent to 1 recipient");
  });

  it("blocks an invalid recipient client-side", async () => {
    openModal();

    await userEvent.click(screen.getByText("Email"));
    const field = screen.getByRole("combobox");
    await userEvent.type(field, "not-an-email{enter}");
    await userEvent.click(screen.getByRole("button", { name: /^send$/i }));

    expect(emailQuizPdf).not.toHaveBeenCalled();
    expect(msgError).toHaveBeenCalledWith(
      "Invalid email address: not-an-email",
    );
  });

  it("sends a valid recipient list", async () => {
    emailQuizPdf.mockResolvedValue({ sent: 2 });
    openModal();

    await userEvent.click(screen.getByText("Email"));
    const field = screen.getByRole("combobox");
    await userEvent.type(field, "a@x.com{enter}b@y.com{enter}");
    await userEvent.click(screen.getByRole("button", { name: /^send$/i }));

    expect(emailQuizPdf).toHaveBeenCalledWith("q1", {
      variant: "student",
      recipients: ["a@x.com", "b@y.com"],
      message: undefined,
    });
  });
});
