import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("TipPostModule", (m) => {
  const tipPost = m.contract("TipPost");

  return { tipPost };
});
