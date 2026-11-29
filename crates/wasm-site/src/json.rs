use serde::ser::SerializeStruct as _;
use serde::{Serialize, Serializer};

pub struct Woothee<'a>(pub &'a woothee::parser::WootheeResult<'a>);

impl Serialize for Woothee<'_> {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        let mut s = serializer.serialize_struct("Woothee", 7)?;
        s.serialize_field("name", self.0.name)?;
        s.serialize_field("category", self.0.category)?;
        s.serialize_field("os", self.0.os)?;
        s.serialize_field("os_version", &self.0.os_version)?;
        s.serialize_field("browser_type", self.0.browser_type)?;
        s.serialize_field("version", self.0.version)?;
        s.serialize_field("vendor", self.0.vendor)?;
        s.end()
    }
}

struct Product<'a>(&'a user_agent_parser::Product<'a>);

impl Serialize for Product<'_> {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        let mut s = serializer.serialize_struct("Product", 5)?;
        s.serialize_field("name", &self.0.name)?;
        s.serialize_field("major", &self.0.major)?;
        s.serialize_field("minor", &self.0.minor)?;
        s.serialize_field("patch", &self.0.patch)?;
        s.serialize_field("patch_minor", &self.0.patch_minor)?;
        s.end()
    }
}

struct Os<'a>(&'a user_agent_parser::OS<'a>);

impl Serialize for Os<'_> {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        let mut s = serializer.serialize_struct("OS", 5)?;
        s.serialize_field("name", &self.0.name)?;
        s.serialize_field("major", &self.0.major)?;
        s.serialize_field("minor", &self.0.minor)?;
        s.serialize_field("patch", &self.0.patch)?;
        s.serialize_field("patch_minor", &self.0.patch_minor)?;
        s.end()
    }
}

struct Device<'a>(&'a user_agent_parser::Device<'a>);

impl Serialize for Device<'_> {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        let mut s = serializer.serialize_struct("Device", 3)?;
        s.serialize_field("name", &self.0.name)?;
        s.serialize_field("brand", &self.0.brand)?;
        s.serialize_field("model", &self.0.model)?;
        s.end()
    }
}

pub struct UserAgentParser<'a> {
    pub product: &'a user_agent_parser::Product<'a>,
    pub os: &'a user_agent_parser::OS<'a>,
    pub device: &'a user_agent_parser::Device<'a>,
}

impl Serialize for UserAgentParser<'_> {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        let mut s = serializer.serialize_struct("UserAgentParser", 3)?;
        s.serialize_field("product", &Product(self.product))?;
        s.serialize_field("os", &Os(self.os))?;
        s.serialize_field("device", &Device(self.device))?;
        s.end()
    }
}

pub fn to_json<T: Serialize>(value: &T) -> String {
    serde_json::to_string_pretty(value).unwrap_or_else(|e| format!("JSON serialization error: {e}"))
}
