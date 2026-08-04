export default class UserDTO {
    static getUserTokenFrom = (user) => ({
        name: `${user.first_name} ${user.last_name}`,
        role: user.role,
        email: user.email,
        id: user._id
    });

    static getUserResponseFrom = (user) => ({
        id: user._id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        role: user.role,
        pets: user.pets
    });
}
