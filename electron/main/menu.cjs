const { Menu } = require("electron");

function createMenu() {
  const template = [
    {
      label: "File",
      submenu: [
        { label: "Open" },
        { label: "Save" },
        { type: "separator" },
        { role: "quit" },
      ],
    },
    {
      label: "Edit",
      submenu: [{ role: "copy" }, { role: "paste" }],
    },
    {
      label: "View",
      submenu: [{ role: "reload" }, { role: "toggleDevTools" }],
    },
    {
      label: "Help",
      submenu: [
        {
          label: "About",
          click() {
            console.log("Hospital Management");
          },
        },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

module.exports = {
  createMenu,
};
