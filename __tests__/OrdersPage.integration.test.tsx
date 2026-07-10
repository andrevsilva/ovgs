import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppDataProvider } from "@/context/AppDataContext";
import OrdersPage from "@/app/orders/page";
import { _resetForTests } from "@/services/api";

jest.mock("next/link", () => {
  const MockLink = ({
    children,
    href,
  }: {
    children: React.ReactNode;
    href: string;
  }) => <a href={href}>{children}</a>;
  MockLink.displayName = "MockLink";
  return MockLink;
});

describe("Orders page (integration)", () => {
  beforeEach(() => {
    _resetForTests();
  });

  it("lists the existing sales orders with the customer name resolved via context", async () => {
    render(
      <AppDataProvider>
        <OrdersPage />
      </AppDataProvider>,
    );

    const matches = await screen.findAllByText("Distribuidora Atlas Ltda");
    expect(matches.length).toBeGreaterThan(0);
    expect(screen.getByTestId("orders-table")).toBeInTheDocument();
  });

  it("filters sales orders by status and updates the table", async () => {
    const user = userEvent.setup();

    render(
      <AppDataProvider>
        <OrdersPage />
      </AppDataProvider>,
    );

    await screen.findByTestId("orders-table");

    const statusSelect = screen.getByLabelText("Status");
    await user.selectOptions(statusSelect, "DELIVERED");

    await waitFor(() => {
      const rows = screen.getAllByRole("row").slice(1);
      expect(rows.length).toBeGreaterThan(0);
      rows.forEach((row) => {
        expect(row).toHaveTextContent("Entregue");
      });
    });
  });

  it("shows an empty state when the filters return no sales orders", async () => {
    const user = userEvent.setup();

    render(
      <AppDataProvider>
        <OrdersPage />
      </AppDataProvider>,
    );

    await screen.findByTestId("orders-table");

    const customerSelect = screen.getByLabelText("Cliente");
    await user.selectOptions(customerSelect, "Construtora Horizonte");
    const statusSelect = screen.getByLabelText("Status");
    await user.selectOptions(statusSelect, "DELIVERED");

    await waitFor(() => {
      expect(
        screen.getByText(
          "Nenhuma Ordem de Venda encontrada para os filtros aplicados.",
        ),
      ).toBeInTheDocument();
    });
  });
});
