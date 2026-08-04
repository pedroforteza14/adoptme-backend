import GenericRepository from './GenericRepository.js';

export default class PetRepository extends GenericRepository {
    constructor(dao) {
        super(dao);
    }

    getPetById = (id) => this.getBy({ _id: id });
}
